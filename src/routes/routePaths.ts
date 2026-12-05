/**
 * routes/routePaths.ts
 * Caminhos centralizados de rota — evita strings mágicas espalhadas
 * pelos componentes e facilita renomear rotas no futuro.
 */
export const ROUTES = {
  login: '/login',
  register: '/cadastro',

  // Área do Cliente (3 páginas)
  client: '/cliente', // Cardápio de hoje
  clientOrders: '/cliente/pedidos', // Meus pedidos
  clientSettings: '/cliente/configuracoes', // Configurações

  // Área do Administrador (6 páginas)
  admin: '/admin', // Dashboard
  adminMenu: '/admin/cardapio', // Gestão de cardápio
  adminOrders: '/admin/pedidos', // Histórico de pedidos
  adminNotes: '/admin/anotacoes', // Anotações
  adminReport: '/admin/relatorio', // Relatório mensal
  adminSettings: '/admin/configuracoes', // Configurações
} as const;
