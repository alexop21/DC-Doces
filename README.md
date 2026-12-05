# DC Doces — Reservas e Fiado

Sistema de reserva de doces com controle de crédito ("fiado", limite padrão R$ 100,00).
**React + TypeScript + styled-components + Firebase (Auth + Firestore).**

Implementados: **Login/Cadastro**, **Área do Cliente** (3 páginas + carrinho) e **Área do Administrador** (6 páginas).
Os dados são lidos **sob demanda** (sem listeners em tempo real) e ficam em cache — ver "Cache e leituras".

## Como rodar

```bash
npm install
cp .env.example .env        # preencha com as credenciais do seu projeto Firebase
npm run seed:demo           # (1ª vez) contas, cardápio, pedidos, anotações e configurações de exemplo
# publique as regras: Console Firebase > Firestore > Regras (conteúdo de firestore.rules)
npm run dev
```

> A ordem importa: rode o `seed:demo` **antes** de publicar `firestore.rules`.
> As regras impedem criar admin ou conta já bloqueada pelo app — o seed precisa
> dessa permissão (ele roda com o SDK de cliente).

Contas do seed: `cliente@dcdoces.com.br / cliente123`, `devedor@dcdoces.com.br / devedor123`
(R$ 104, bloqueado — para ver o estado "Bloqueado") e `admin@dcdoces.com.br / admin123`.

## Rotas

| Rota | Perfil | Página |
|---|---|---|
| `/login`, `/cadastro` | público | Entrar / Criar conta de cliente |
| `/cliente` | client | **Cardápio de hoje**: filtro Doce/Salgado/Outros, saldo e **carrinho** (drawer + comprovante com o código) |
| `/cliente/pedidos` | client | **Meus pedidos** (status em tempo real) |
| `/cliente/configuracoes` | client | **Configurações** (foto de perfil, nome, telefone, senha, aparência) |
| `/admin` | admin | **Dashboard**: métricas, ranking com avatar, inadimplência com **abatimento parcial** |
| `/admin/cardapio` | admin | **Gestão de cardápio**: categoria (radio), novo/editar/remover + steppers |
| `/admin/pedidos` | admin | **Histórico de pedidos**: dropdown de status |
| `/admin/anotacoes` | admin | **Anotações** (sugestão, compra, ingrediente, geral) |
| `/admin/relatorio` | admin | **Relatório mensal** + devedores + exportar CSV |
| `/admin/configuracoes` | admin | **Configurações**: loja, limite padrão, senha, tema padrão |

## Estrutura

```
src/
├── components/        AppShell, PageHeader, Avatar, AvatarUploader, RefreshButton, Modal, StatusChip, AuthLayout, FormField, AuthButton, AlertMessage
│   ├── client/        ClientLayout, DebtCard, ProductCard, CartDrawer (+ botão), OrderReceiptModal
│   └── admin/         AdminLayout, DebtorRow (abatimento), ui
├── contexts/          AuthContext, ThemeContext, StoreContext (settings/store), CartContext
├── hooks/             useCachedQuery (base), useProducts, useClientOrders, useAdminData
├── pages/             Login, Register, Client* (3), Admin* (6)
├── routes/            AppRoutes, ProtectedRoute, routePaths
├── services/          firebase, cache, auth, user, product, order, note, settings, avatar
├── styles/            theme (tokens + 4 temas), GlobalStyle
├── types/             User, Product, Order, Note
└── utils/             business (dívida, abatimento), cart, metrics, report (CSV), format
```

## Cache e leituras

Nenhuma tela usa `onSnapshot`. Cada listagem é lida uma vez (`getDocs`/`getDoc`) e guardada em memória
(`services/cache.ts`; chaves `products`, `orders:client:{uid}`, `orders:all`, `orders:month:AAAA-MM`, `clients`, `notes`, `settings`).
Ela só é lida de novo quando:

1. o usuário clica em **↻ Atualizar dados** (cabeçalho das telas de listagem);
2. o próprio usuário faz uma mutação que a afeta — checkout, editar produto, mudar status, abater dívida, salvar nota
   (invalidação, ou ajuste local do cache no stepper de estoque e na troca de status);
3. a tela é aberta com dados de mais de **5 minutos** (TTL de segurança; não há polling).

O cache é esvaziado a cada login/logout. Consequência: o cliente só vê o novo status do pedido (ou um desbloqueio feito pelo
admin) ao clicar em "Atualizar dados". O checkout sempre valida no banco, então estoque e limite nunca dependem do cache.

## Schema do Firestore

```
users/{uid}        { uid, name, email, phone?, photoURL?, role: 'client'|'admin', currentDebt, creditLimit, isBlocked }
products/{id}      { id, name, category: 'Doce'|'Salgado'|'Outros', description, price, stock, emoji }
orders/{DC-1043}   { id, clientId, clientName, items: [{ productId, name, quantity, unitPrice }],
                     itemsSummary, value, status, createdAt }
                   status: andamento | preparando | entregue | naopago | pago
notes/{id}         { id, type: sugestao|compra|ingrediente|geral, text, createdAt }
settings/store     { storeName, defaultCreditLimit, themeId }   — auxiliar
counters/orders    { last }   — último número de ticket emitido (auxiliar)
```
Produtos sem `category` aparecem como "Outros"; pedidos antigos (`items` em texto) continuam legíveis.

## Carrinho e checkout

Estado em memória (`CartContext`): só `{productId, quantity}`. Cada "+" respeita **estoque** e **limite restante**
(`utils/cart.ts`). `checkoutCart` roda em **uma transação**: relê usuário e produtos, recalcula o total com os preços do
banco, exige `currentDebt + total <= creditLimit` e estoque suficiente, baixa o estoque de todos os itens, gera o ticket
`DC-xxxx`, cria o pedido `andamento` e soma à dívida (bloqueando ao atingir o limite). Se um item falhar, nada é gravado.

## Foto de perfil

Redimensionada no navegador (256×256 JPEG), enviada ao Storage em `avatars/{uid}`; a URL vai para `users.photoURL`.
Sem Storage habilitado ou regras publicadas, cai no fallback: miniatura 128×128 inline em `photoURL`.

## Regras do fiado de ponta a ponta

1. **Reservar** soma o preço à dívida; ao atingir o limite o cliente é bloqueado (botões mostram "Bloqueado").
2. **Pedido → "Pago"** (Admin > Pedidos) abate o valor da dívida e desbloqueia se ficar abaixo do limite.
   Sair de "Pago" (estorno) devolve o valor à dívida. Demais status só mudam o chip do cliente.
3. **Abatimento parcial** (Dashboard): `0 < valor <= saldo devedor` (validado na tela, no serviço e nas regras: dívida nunca
   < 0). Subtrai da dívida, recalcula o bloqueio (< limite ⇒ desbloqueia) e dá baixa ("Pago") nos pedidos mais antigos que
   o valor já cobre por inteiro. A sobra vira *crédito* (dívida − soma dos pedidos em aberto, sem campo extra) e é
   descontada se o admin marcar o próximo pedido como "Pago" — a conta fecha em zero. "Quitar tudo" preenche o saldo.
4. **Ranking**: pedidos concluídos/pagos do mês, por valor gasto e nº de pedidos, com avatar.
5. **Métricas do mês** (`utils/metrics.ts`): *concluído/vendido* = entregue, não pago ou pago;
   *lucro/arrecadado* = soma dos pedidos **pagos** (o sistema não registra custo, então é receita recebida).
   O "mês" é o da data de criação do pedido.
6. **Limite padrão** (Configurações) vale para **novos cadastros**; clientes existentes mantêm o limite atual.

## Atualizando um projeto já em uso

```bash
npm run seed:demo      # opcional (recria dados de exemplo; zera estoque/dívida de teste)
# Console Firebase > Firestore > Regras: cole firestore.rules e publique
# Console Firebase > Storage > Começar; em Regras, cole storage.rules e publique
```
Não é preciso criar índices: todas as consultas usam um único campo (filtro/ordenação).
O admin precisa existir em `users` com `role: "admin"` (o seed cria `admin@dcdoces.com.br`).

## Limitações conhecidas / próximos passos

1. **Segurança da reserva.** Sem Cloud Functions, a reserva roda no navegador. `firestore.rules` limita o estrago
   (cliente só aumenta a própria dívida, baixa estoque de 1 em 1, não altera role/limite), mas não prova que o
   pedido corresponde ao produto baixado. Para garantia total, mova `reserveProduct` para uma Cloud Function
   *callable* (plano Blaze). **Teste as regras no Emulator/Rules Playground antes de produção.**
2. **E-mail** é somente leitura nas Configurações (trocar e-mail no Firebase Auth exige verificação).
3. **Tema**: cada pessoa escolhe o seu (localStorage); a escolha do Admin vira o padrão da loja (`settings/store`).
4. Itens do cardápio usam emoji; o campo "link da foto" do protótipo não existe no schema e foi omitido.
5. O Histórico mostra os 200 pedidos mais recentes; o Dashboard/Relatório consultam o mês inteiro.
