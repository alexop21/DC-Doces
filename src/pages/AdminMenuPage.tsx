/**
 * pages/AdminMenuPage.tsx
 * Admin 2/6 — Gestão de cardápio: adicionar, editar e remover itens (`products`)
 * com categoria fixa (Doce / Salgado / Outros) e ajustar o estoque com os steppers
 * (+ / –). Leitura única + cache: cada mutação aqui atualiza o cache local; os
 * clientes veem a mudança quando atualizarem o cardápio deles.
 */
import { useState, FormEvent } from 'react';
import styled from 'styled-components';
import { useProducts } from '../hooks/useProducts';
import { adjustStock, createProduct, deleteProduct, updateProduct } from '../services/productService';
import { Product, ProductCategory } from '../types';
import { dataCache } from '../services/cache';
import { PRODUCT_CATEGORIES } from '../utils/business';
import { RefreshButton } from '../components/RefreshButton';
import { formatCurrency } from '../utils/format';
import { PageBody, PageHeader } from '../components/PageHeader';
import { FormField } from '../components/FormField';
import { AlertMessage } from '../components/AlertMessage';
import { pickBackground } from '../components/client/ProductCard';
import { Button, Empty, FieldRow, FormCard, Mono, SuccessBox } from '../components/admin/ui';

const Item = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 14px;
  margin-bottom: 10px;
  flex-wrap: wrap;

  .thumb {
    width: 46px;
    height: 46px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    flex-shrink: 0;
  }

  .mi {
    flex: 1;
    min-width: 120px;
  }

  h5 {
    margin: 0 0 2px;
    font-size: 13.5px;
    font-family: ${({ theme }) => theme.fonts.display};
  }

  p {
    margin: 0;
    font-size: 11px;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const Stepper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  button {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    border: 1px solid ${({ theme }) => theme.colors.line};
    background: ${({ theme }) => theme.colors.paper};
    color: ${({ theme }) => theme.colors.ink};
    cursor: pointer;
    font-weight: 700;
  }

  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  span {
    font-family: ${({ theme }) => theme.fonts.mono};
    font-weight: 700;
    font-size: 13px;
    min-width: 26px;
    text-align: center;
  }
`;

const Radios = styled.fieldset`
  border: none;
  padding: 0;
  margin: 0 0 16px;

  legend {
    font-size: 11.5px;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.muted};
    text-transform: uppercase;
    letter-spacing: 0.6px;
    padding: 0;
    margin-bottom: 8px;
  }

  .options {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  label {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 14px;
    border: 1px solid ${({ theme }) => theme.colors.line};
    border-radius: 99px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  label:has(input:checked) {
    border-color: ${({ theme }) => theme.colors.plum};
    background: ${({ theme }) => theme.colors.pinkLight};
  }

  input {
    accent-color: ${({ theme }) => theme.colors.pinkDeep};
  }
`;

const CategoryPill = styled.span`
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 99px;
  background: ${({ theme }) => theme.colors.goldLight};
  color: ${({ theme }) => theme.colors.plum};
  margin-left: 6px;
  vertical-align: middle;
`;

interface FormState {
  name: string;
  category: ProductCategory;
  emoji: string;
  description: string;
  price: string;
  stock: string;
}

const EMPTY_FORM: FormState = { name: '', category: 'Doce', emoji: '', description: '', price: '', stock: '10' };

type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = 'Informe o nome do item.';
  if (!PRODUCT_CATEGORIES.includes(values.category)) errors.category = 'Escolha uma categoria.';
  if (!values.emoji.trim()) errors.emoji = 'Informe um emoji para o card.';

  const price = Number(values.price.replace(',', '.'));
  if (!values.price.trim() || Number.isNaN(price) || price < 0) errors.price = 'Informe um preço válido.';

  const stock = Number(values.stock);
  if (!values.stock.trim() || !Number.isInteger(stock) || stock < 0) errors.stock = 'Informe uma quantidade inteira.';

  return errors;
}

export function AdminMenuPage() {
  const { products, loading, refreshing, error, updatedAt, refresh } = useProducts();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function openNew() {
    setEditingId(null);
    setValues(EMPTY_FORM);
    setErrors({});
    setFormOpen((open) => !open || editingId !== null);
  }

  function openEdit(product: Product) {
    setEditingId(product.id);
    setValues({
      name: product.name,
      category: product.category,
      emoji: product.emoji,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
    });
    setErrors({});
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setNotice(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const data = {
      name: values.name.trim(),
      category: values.category,
      emoji: values.emoji.trim(),
      description: values.description.trim(),
      price: Number(values.price.replace(',', '.')),
      stock: Number(values.stock),
    };

    setSaving(true);
    try {
      if (editingId) await updateProduct(editingId, data);
      else await createProduct(data);

      dataCache.invalidate('products'); // relê o cardápio com a mudança
      setNotice(editingId ? 'Item atualizado.' : 'Item adicionado ao cardápio.');
      setFormOpen(false);
      setEditingId(null);
      setValues(EMPTY_FORM);
    } catch {
      setActionError('Não foi possível salvar o item. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleStock(product: Product, delta: 1 | -1) {
    setActionError(null);
    try {
      await adjustStock(product.id, delta);
      // Ajuste local no cache: evita reler o cardápio inteiro a cada clique.
      dataCache.patch<Product[]>('products', (list) =>
        list.map((p) => (p.id === product.id ? { ...p, stock: Math.max(0, p.stock + delta) } : p))
      );
    } catch {
      setActionError('Não foi possível ajustar o estoque. Tente novamente.');
    }
  }

  async function handleRemove(product: Product) {
    if (!window.confirm(`Remover "${product.name}" do cardápio? Os pedidos já feitos não são afetados.`)) return;
    setActionError(null);
    try {
      await deleteProduct(product.id);
      dataCache.invalidate('products');
      if (editingId === product.id) setFormOpen(false);
    } catch {
      setActionError('Não foi possível remover o item. Tente novamente.');
    }
  }

  return (
    <>
      <PageHeader
        title="Gestão de cardápio"
        subtitle="Cadastre e edite os itens disponíveis para reserva"
        action={
          <>
            <RefreshButton updatedAt={updatedAt} busy={refreshing} onRefresh={refresh} />
            <Button onClick={openNew}>+ Novo item</Button>
          </>
        }
      />

      <PageBody>
        {error && <AlertMessage>{error}</AlertMessage>}
        {actionError && <AlertMessage>{actionError}</AlertMessage>}
        {notice && <SuccessBox role="status">{notice}</SuccessBox>}

        {formOpen && (
          <FormCard as="section" aria-label={editingId ? 'Editar item' : 'Novo item'}>
            <form onSubmit={handleSubmit} noValidate>
              <FieldRow>
                <FormField
                  label="Nome do item"
                  placeholder="Ex: Bolo de Cenoura"
                  value={values.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  error={errors.name}
                />
                <FormField
                  label="Emoji"
                  placeholder="🍰"
                  maxLength={8}
                  value={values.emoji}
                  onChange={(e) => updateField('emoji', e.target.value)}
                  error={errors.emoji}
                />
              </FieldRow>
              <Radios>
                <legend>Categoria</legend>
                <div className="options">
                  {PRODUCT_CATEGORIES.map((category) => (
                    <label key={category}>
                      <input
                        type="radio"
                        name="category"
                        value={category}
                        checked={values.category === category}
                        onChange={() => updateField('category', category)}
                      />
                      {category}
                    </label>
                  ))}
                </div>
              </Radios>
              <FormField
                label="Descrição"
                placeholder="Ingredientes / detalhes do item"
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
              <FieldRow>
                <FormField
                  label="Preço (R$)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={values.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  error={errors.price}
                />
                <FormField
                  label="Qtd. em estoque"
                  type="number"
                  min="0"
                  value={values.stock}
                  onChange={(e) => updateField('stock', e.target.value)}
                  error={errors.stock}
                />
              </FieldRow>
              <div style={{ display: 'flex', gap: 10 }}>
                <Button type="submit" $variant="dark" disabled={saving}>
                  {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Salvar item no cardápio'}
                </Button>
                <Button type="button" $variant="ghost" onClick={() => setFormOpen(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </FormCard>
        )}

        {loading ? (
          <Empty role="status">Carregando cardápio…</Empty>
        ) : products.length === 0 ? (
          <Empty>
            <div className="icon" aria-hidden="true">
              🧁
            </div>
            Nenhum item cadastrado. Use “+ Novo item”.
          </Empty>
        ) : (
          products.map((product) => (
            <Item key={product.id}>
              <div className="thumb" style={{ background: pickBackground(product.id) }} aria-hidden="true">
                {product.emoji}
              </div>
              <div className="mi">
                <h5>
                  {product.name}
                  <CategoryPill>{product.category}</CategoryPill>
                </h5>
                <p>
                  <Mono>{formatCurrency(product.price)}</Mono> · {product.description}
                </p>
              </div>
              <Stepper role="group" aria-label={`Estoque de ${product.name}`}>
                <button type="button" disabled={product.stock <= 0} onClick={() => handleStock(product, -1)} aria-label="Diminuir estoque">
                  –
                </button>
                <span>{product.stock}</span>
                <button type="button" onClick={() => handleStock(product, 1)} aria-label="Aumentar estoque">
                  +
                </button>
              </Stepper>
              <Button $variant="ghost" $small onClick={() => openEdit(product)}>
                Editar
              </Button>
              <Button $variant="danger" $small onClick={() => handleRemove(product)}>
                Remover
              </Button>
            </Item>
          ))
        )}
      </PageBody>
    </>
  );
}
