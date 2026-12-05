/**
 * pages/AdminNotesPage.tsx
 * Admin 4/6 — Anotações operacionais (`notes`): sugestões de clientes,
 * listas de compras, ingredientes e notas gerais, em post-its coloridos.
 */
import { useState, FormEvent } from 'react';
import styled from 'styled-components';
import { useNotes } from '../hooks/useAdminData';
import { createNote, deleteNote } from '../services/noteService';
import { NoteType } from '../types';
import { formatOrderDate } from '../utils/format';
import { dataCache } from '../services/cache';
import { RefreshButton } from '../components/RefreshButton';
import { PageBody, PageHeader } from '../components/PageHeader';
import { AlertMessage } from '../components/AlertMessage';
import { Button, Empty, FieldWrap, FormCard } from '../components/admin/ui';

const NOTE_TYPES: { value: NoteType; label: string; short: string; bg: string }[] = [
  { value: 'sugestao', label: 'Sugestão de cliente', short: 'Sugestão', bg: '#FDE7EE' },
  { value: 'compra', label: 'Lista de compras', short: 'Lista de compras', bg: '#E7F0DA' },
  { value: 'ingrediente', label: 'Ingrediente', short: 'Ingrediente', bg: '#FBEBD2' },
  { value: 'geral', label: 'Geral', short: 'Geral', bg: '#E4EEF7' },
];

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 14px;

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    grid-template-columns: 1fr;
  }
`;

const Note = styled.article<{ $bg: string }>`
  background: ${({ $bg }) => $bg};
  color: #2b1b22; /* post-its são sempre claros: texto escuro em qualquer tema */
  border-radius: 14px;
  padding: 14px;
  min-height: 110px;
  position: relative;
  box-shadow: 0 6px 14px -10px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;

  h6 {
    margin: 0 0 6px;
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    font-weight: 800;
  }

  p {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    flex: 1;
  }

  footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
    font-size: 10.5px;
    opacity: 0.65;
  }

  button {
    border: none;
    background: transparent;
    cursor: pointer;
    font-size: 11px;
    font-weight: 700;
    color: inherit;
    text-decoration: underline;
    padding: 0;
  }
`;

export function AdminNotesPage() {
  const { data: notes, loading, refreshing, error, updatedAt, refresh } = useNotes();

  const [type, setType] = useState<NoteType>('sugestao');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) return;

    setActionError(null);
    setSaving(true);
    try {
      await createNote(type, clean);
      dataCache.invalidate('notes');
      setText('');
    } catch {
      setActionError('Não foi possível salvar a anotação. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir esta anotação?')) return;
    setActionError(null);
    try {
      await deleteNote(id);
      dataCache.invalidate('notes');
    } catch {
      setActionError('Não foi possível excluir a anotação. Tente novamente.');
    }
  }

  return (
    <>
      <PageHeader
        title="Anotações"
        subtitle="Sugestões, listas de compras e lembretes da confeitaria"
        action={<RefreshButton updatedAt={updatedAt} busy={refreshing} onRefresh={refresh} />}
      />

      <PageBody>
        {error && <AlertMessage>{error}</AlertMessage>}
        {actionError && <AlertMessage>{actionError}</AlertMessage>}

        <FormCard as="section">
          <form onSubmit={handleSubmit}>
            <FieldWrap>
              <label htmlFor="note-type">Tipo</label>
              <select id="note-type" value={type} onChange={(e) => setType(e.target.value as NoteType)}>
                {NOTE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </FieldWrap>
            <FieldWrap>
              <label htmlFor="note-text">Anotação</label>
              <textarea
                id="note-text"
                value={text}
                maxLength={500}
                placeholder="Ex: comprar 2kg de chocolate belga para o fim de semana"
                onChange={(e) => setText(e.target.value)}
              />
            </FieldWrap>
            <Button type="submit" disabled={saving || !text.trim()}>
              {saving ? 'Salvando…' : 'Adicionar anotação'}
            </Button>
          </form>
        </FormCard>

        {loading ? (
          <Empty role="status">Carregando anotações…</Empty>
        ) : notes.length === 0 ? (
          <Empty>
            <div className="icon" aria-hidden="true">
              🗒️
            </div>
            Nenhuma anotação ainda.
          </Empty>
        ) : (
          <Grid>
            {notes.map((note) => {
              const meta = NOTE_TYPES.find((t) => t.value === note.type) ?? NOTE_TYPES[3];
              return (
                <Note key={note.id} $bg={meta.bg}>
                  <h6>{meta.short}</h6>
                  <p>{note.text}</p>
                  <footer>
                    <span>{formatOrderDate(note.createdAt)}</span>
                    <button type="button" onClick={() => handleDelete(note.id)} aria-label="Excluir anotação">
                      excluir
                    </button>
                  </footer>
                </Note>
              );
            })}
          </Grid>
        )}
      </PageBody>
    </>
  );
}
