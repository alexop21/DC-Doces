/**
 * types/index.ts
 * Modelos de domínio dos documentos do Firestore (schema do DC Doces).
 *
 * Coleções: users, products, orders, notes (+ counters/orders, usado apenas
 * para gerar a sequência de tickets DC-1043, DC-1044...).
 */

/**
 * Perfis de acesso.
 * - 'client': criado pela tela de Cadastro.
 * - 'admin':  provisionado previamente no backend (Console/seed), nunca
 *             criado pela interface de cadastro.
 */
export type UserRole = 'client' | 'admin';

/** Documento da coleção `users` (id do documento = uid do Firebase Auth). */
export interface User {
  uid: string;
  name: string;
  email: string;
  /** Opcional: editável em Configurações. */
  phone?: string;
  /** Foto de perfil: URL do Firebase Storage (avatars/{uid}) ou, no fallback, data URL pequena. */
  photoURL?: string;
  role: UserRole;
  /** Saldo em aberto ("fiado"). */
  currentDebt: number;
  /** Limite de crédito (padrão R$ 100,00). */
  creditLimit: number;
  isBlocked: boolean;
}

export type ProductCategory = 'Doce' | 'Salgado' | 'Outros';

/** Documento da coleção `products`. */
export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  stock: number;
  emoji: string;
}

/** Ciclo de vida de um pedido (gerido pelo Admin). */
export type OrderStatus = 'andamento' | 'preparando' | 'entregue' | 'naopago' | 'pago';

/** Linha de um pedido (preço congelado no momento da compra). */
export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

/**
 * Documento da coleção `orders` (id do documento = ticket, ex.: "DC-1042").
 * No app, `createdAt` já chega convertido de Timestamp para Date.
 */
export interface Order {
  id: string;
  clientId: string;
  clientName: string;
  /** Linhas do pedido. Pedidos antigos (texto livre) chegam como lista vazia + itemsSummary. */
  items: OrderItem[];
  /** Resumo para exibição, ex.: "2× Brigadeiro Gourmet, 1× Torta de Limão". */
  itemsSummary: string;
  value: number;
  status: OrderStatus;
  createdAt: Date;
}

export type NoteType = 'sugestao' | 'compra' | 'ingrediente' | 'geral';

/** Documento da coleção `notes` (uso futuro pelo painel Admin). */
export interface Note {
  id: string;
  type: NoteType;
  text: string;
  createdAt: Date;
}

/**
 * Documento único `settings/store` (configurações da loja, editadas pelo Admin).
 * Se ainda não existir, o app usa os valores padrão de `utils/business.ts`.
 */
export interface StoreSettings {
  storeName: string;
  /** Limite de crédito aplicado a NOVOS cadastros (clientes existentes não mudam). */
  defaultCreditLimit: number;
  /** Paleta padrão para quem ainda não escolheu uma própria. */
  themeId: 'classic' | 'mono' | 'bege' | 'rosa';
}
