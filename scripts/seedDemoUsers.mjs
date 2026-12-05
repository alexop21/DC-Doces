/**
 * scripts/seedDemoUsers.mjs
 *
 * Popula o Firebase com dados de demonstração no schema do DC Doces:
 *   - 3 contas (Auth + documento em `users/{uid}`);
 *   - o cardápio em `products` (com `category`);
 *   - o contador de tickets `counters/orders` (próxima reserva = DC-1043);
 *   - `settings/store`, 4 anotações e 8 pedidos do mês atual (dívidas coerentes
 *     com os pedidos em aberto: Marina R$ 28,50 · Rafael R$ 104,00).
 *   - 11 produtos em 3 categorias (Doce, Salgado, Outros).
 *
 * Contas criadas:
 *   Cliente em dia -> cliente@dcdoces.com.br | cliente123 | role "client" (dívida R$ 0)
 *   Cliente bloqueado -> devedor@dcdoces.com.br | devedor123 | role "client" (R$ 104, bloqueado)
 *   Admin          -> admin@dcdoces.com.br   | admin123   | role "admin"
 *
 * Como rodar:
 *   npm run seed:demo
 *
 * ATENÇÃO: este script usa o SDK de cliente, então roda ANTES de você publicar
 * as regras restritas de `firestore.rules` (que, de propósito, impedem criar
 * admin ou conta já bloqueada pela interface). Depois do seed, publique as regras.
 * Rodar de novo recria as contas/produtos com os valores abaixo (zera estoque
 * e dívida de teste).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Lê o .env do projeto sem depender de nenhuma dependência extra (dotenv etc). */
function loadEnv() {
  const envPath = resolve(__dirname, '..', '.env');
  const content = readFileSync(envPath, 'utf-8');
  const env = {};

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = line.slice(0, separatorIndex).trim();
    const value = line
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^"(.*)"$/, '$1');

    env[key] = value;
  }

  return env;
}

const env = loadEnv();

// Mesma config usada em src/services/firebase.ts, só que lida do .env
// diretamente (este script roda em Node puro, fora do Vite).
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const CREDIT_LIMIT = 100;

// O admin fica por último: é a sessão ativa ao gravar produtos e contador.
const DEMO_ACCOUNTS = [
  {
    email: 'cliente@dcdoces.com.br',
    password: 'cliente123',
    name: 'Marina Souza',
    phone: '(47) 99911-2233',
    role: 'client',
    currentDebt: 28.5, // = pedidos DC-1042 (16,50) + DC-1029 (12,00) em aberto
    isBlocked: false,
  },
  {
    email: 'devedor@dcdoces.com.br',
    password: 'devedor123',
    name: 'Rafael Lima',
    phone: '',
    role: 'client',
    currentDebt: 104,
    isBlocked: true,
  },
  {
    email: 'admin@dcdoces.com.br',
    password: 'admin123',
    name: 'Confeitaria DC',
    phone: '',
    role: 'admin',
    currentDebt: 0,
    isBlocked: false,
  },
];

const DEMO_NOTES = [
  { id: 'note_001', type: 'sugestao', text: 'Cliente Carla pediu opção de brigadeiro com pistache.' },
  { id: 'note_002', type: 'compra', text: 'Comprar 2kg de chocolate belga e 1L de creme de leite fresco.' },
  { id: 'note_003', type: 'ingrediente', text: 'Estoque de leite condensado acabando — repor até sexta.' },
  { id: 'note_004', type: 'geral', text: 'Fechar encomendas de festa junina até quarta-feira.' },
];

const DEMO_PRODUCTS = [
  { id: 'prod_001', name: 'Brigadeiro Gourmet', category: 'Doce', description: 'Chocolate belga, granulado crocante', price: 3.5, stock: 24, emoji: '🍫' },
  { id: 'prod_002', name: 'Beijinho de Coco', category: 'Doce', description: 'Coco fresco ralado na hora', price: 3.5, stock: 18, emoji: '🥥' },
  { id: 'prod_003', name: 'Bolo de Chocolate', category: 'Doce', description: 'Fatia com cobertura cremosa', price: 8, stock: 0, emoji: '🍰' },
  { id: 'prod_004', name: 'Torta de Limão', category: 'Doce', description: 'Massa amanteigada, creme de limão', price: 9.5, stock: 6, emoji: '🍋' },
  { id: 'prod_005', name: 'Cupcake Red Velvet', category: 'Doce', description: 'Cobertura de cream cheese', price: 7, stock: 2, emoji: '🧁' },
  { id: 'prod_006', name: 'Pudim de Leite', category: 'Doce', description: 'Receita da casa, calda de caramelo', price: 6.5, stock: 0, emoji: '🍮' },
  { id: 'prod_007', name: 'Palha Italiana', category: 'Doce', description: 'Chocolate meio amargo', price: 4, stock: 30, emoji: '🍪' },
  { id: 'prod_008', name: 'Docinho de Uva', category: 'Doce', description: 'Uva verde envolta em açúcar', price: 3, stock: 12, emoji: '🍇' },
  { id: 'prod_009', name: 'Coxinha de Frango', category: 'Salgado', description: 'Massa leve, frango desfiado temperado', price: 5, stock: 15, emoji: '🍗' },
  { id: 'prod_010', name: 'Empada de Palmito', category: 'Salgado', description: 'Massa podre e recheio cremoso', price: 5.5, stock: 10, emoji: '🥧' },
  { id: 'prod_011', name: 'Suco Natural de Laranja', category: 'Outros', description: 'Copo de 300 ml, sem açúcar', price: 6, stock: 8, emoji: '🧃' },
];

// Pedidos no mês atual (dia 1, horários diferentes). `lines` = [id do produto, quantidade].
// Dívida de cada cliente = soma dos pedidos que NÃO estão "pago" (conferido ao final do seed).
const DEMO_ORDERS = [
  { id: 'DC-1042', client: 'cliente', lines: [['prod_001', 2], ['prod_004', 1]], status: 'preparando' }, // 16,50
  { id: 'DC-1038', client: 'cliente', lines: [['prod_005', 1]], status: 'pago' }, // 7,00
  { id: 'DC-1029', client: 'cliente', lines: [['prod_007', 3]], status: 'naopago' }, // 12,00
  { id: 'DC-1041', client: 'cliente', lines: [['prod_007', 4]], status: 'pago' }, // 16,00
  { id: 'DC-1035', client: 'devedor', lines: [['prod_004', 5]], status: 'naopago' }, // 47,50
  { id: 'DC-1036', client: 'devedor', lines: [['prod_003', 6]], status: 'naopago' }, // 48,00
  { id: 'DC-1040', client: 'devedor', lines: [['prod_001', 1], ['prod_009', 1]], status: 'naopago' }, // 8,50
  { id: 'DC-1039', client: 'devedor', lines: [['prod_005', 2]], status: 'pago' }, // 14,00
];

const productById = Object.fromEntries(DEMO_PRODUCTS.map((p) => [p.id, p]));
const round2 = (n) => Math.round(n * 100) / 100;

function buildOrder(order) {
  const items = order.lines.map(([productId, quantity]) => ({
    productId,
    name: productById[productId].name,
    quantity,
    unitPrice: productById[productId].price,
  }));
  return {
    items,
    itemsSummary: items.map((i) => `${i.quantity}× ${i.name}`).join(', '),
    value: round2(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)),
  };
}

async function ensureUser({ email, password, name, phone, role, currentDebt, isBlocked }) {
  let uid;

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    uid = credential.user.uid;
    console.log(`Conta criada: ${email}`);
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      uid = credential.user.uid;
      console.log(`Conta já existia (documento users/ atualizado): ${email}`);
    } else {
      throw error;
    }
  }

  await setDoc(
    doc(db, 'users', uid),
    { uid, name, email, phone, role, currentDebt, creditLimit: CREDIT_LIMIT, isBlocked },
    { merge: true }
  );

  return uid;
}

async function main() {
  const uids = {};
  for (const account of DEMO_ACCOUNTS) {
    // eslint-disable-next-line no-await-in-loop
    uids[account.email.split('@')[0]] = await ensureUser(account);
  }
  const clientNames = { cliente: DEMO_ACCOUNTS[0].name, devedor: DEMO_ACCOUNTS[1].name };

  // Sessão ativa = admin (último da lista).
  for (const product of DEMO_PRODUCTS) {
    // eslint-disable-next-line no-await-in-loop
    await setDoc(doc(db, 'products', product.id), product);
  }
  console.log(`${DEMO_PRODUCTS.length} produtos gravados em products/`);

  await setDoc(doc(db, 'counters', 'orders'), { last: 1042 });

  await setDoc(doc(db, 'settings', 'store'), { storeName: 'DC Doces', defaultCreditLimit: CREDIT_LIMIT, themeId: 'classic' });
  console.log('Configurações da loja gravadas (settings/store)');

  for (const note of DEMO_NOTES) {
    // eslint-disable-next-line no-await-in-loop
    await setDoc(doc(db, 'notes', note.id), { ...note, createdAt: serverTimestamp() });
  }
  console.log(`${DEMO_NOTES.length} anotações gravadas em notes/`);

  const now = new Date();
  for (const [index, order] of DEMO_ORDERS.entries()) {
    const createdAt = Timestamp.fromDate(new Date(now.getFullYear(), now.getMonth(), 1, 8 + index));
    // eslint-disable-next-line no-await-in-loop
    await setDoc(doc(db, 'orders', order.id), {
      id: order.id,
      clientId: uids[order.client],
      clientName: clientNames[order.client],
      ...buildOrder(order),
      status: order.status,
      createdAt,
    });
  }
  console.log(`${DEMO_ORDERS.length} pedidos gravados em orders/`);

  // Conferência: dívida do cliente = soma dos pedidos que não estão "pago".
  for (const account of DEMO_ACCOUNTS.filter((a) => a.role === 'client')) {
    const key = account.email.split('@')[0];
    const open = DEMO_ORDERS.filter((o) => o.client === key && o.status !== 'pago').reduce(
      (sum, o) => sum + buildOrder(o).value,
      0
    );
    if (round2(open) !== account.currentDebt) {
      console.warn(`ATENÇÃO: ${account.name} tem dívida ${account.currentDebt}, mas os pedidos em aberto somam ${round2(open)}.`);
    }
  }
  console.log('Contador de tickets definido (próxima reserva: DC-1043)');

  console.log('\nContas de demonstração prontas para uso:');
  console.log('  Cliente           -> cliente@dcdoces.com.br / cliente123');
  console.log('  Cliente bloqueado -> devedor@dcdoces.com.br / devedor123');
  console.log('  Admin             -> admin@dcdoces.com.br / admin123');
  console.log('\nAgora publique as regras de firestore.rules.');
  process.exit(0);
}

main().catch((error) => {
  console.error('Falha ao criar contas de demonstração:', error);
  process.exit(1);
});
