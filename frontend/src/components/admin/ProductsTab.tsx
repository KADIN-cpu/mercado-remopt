'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, api, type Product } from '@/lib/api';
import { centsToInput, parseFixed } from '@/lib/money';
import { tokens } from '@/lib/theme';

interface Draft {
  name: string;
  price: string;
  stock: string;
}

const toDraft = (p: Product): Draft => ({ name: p.name, price: centsToInput(p.priceCents), stock: String(p.stock) });

/** Converte o formulário em dados da API, ou devolve a mensagem do erro. */
function readDraft(draft: Draft): { name: string; priceCents: number; stock: number } | string {
  const priceCents = parseFixed(draft.price, 2);
  const stock = /^\d+$/.test(draft.stock.trim()) ? Number(draft.stock.trim()) : null;
  if (!draft.name.trim()) return 'Informe o nome do produto.';
  if (!priceCents) return 'Preço inválido. Use, por exemplo, 12,90.';
  if (stock === null) return 'Estoque deve ser um número inteiro (0 ou mais).';
  return { name: draft.name.trim(), priceCents, stock };
}

const errorMessage = (err: unknown) =>
  err instanceof ApiError ? (Array.isArray(err.details) ? (err.details as string[]).join(' ') : err.message) : 'Não foi possível salvar.';

export function ProductsTab() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [newDraft, setNewDraft] = useState<Draft>({ name: '', price: '', stock: '' });
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState<number | 'new' | null>(null);

  useEffect(() => {
    api
      .listProducts()
      .then((list) => {
        setProducts(list);
        setDrafts(Object.fromEntries(list.map((p) => [p.id, toDraft(p)])));
      })
      .catch(() => setMessage({ kind: 'error', text: 'Não foi possível carregar os produtos.' }));
  }, []);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const data = readDraft(newDraft);
    if (typeof data === 'string') return setMessage({ kind: 'error', text: data });
    setSaving('new');
    try {
      const product = await api.admin.createProduct(data);
      setProducts((list) => [...(list ?? []), product].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
      setDrafts((d) => ({ ...d, [product.id]: toDraft(product) }));
      setNewDraft({ name: '', price: '', stock: '' });
      setMessage({ kind: 'success', text: `“${product.name}” cadastrado.` });
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  };

  const save = async (product: Product) => {
    const data = readDraft(drafts[product.id]);
    if (typeof data === 'string') return setMessage({ kind: 'error', text: data });
    setSaving(product.id);
    try {
      const updated = await api.admin.updateProduct(product.id, data);
      setProducts((list) => list?.map((p) => (p.id === updated.id ? updated : p)) ?? null);
      setDrafts((d) => ({ ...d, [updated.id]: toDraft(updated) }));
      setMessage({ kind: 'success', text: `“${updated.name}” atualizado.` });
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) });
    } finally {
      setSaving(null);
    }
  };

  const isDirty = (p: Product) => {
    const d = drafts[p.id];
    return d && (d.name !== p.name || d.price !== centsToInput(p.priceCents) || d.stock !== String(p.stock));
  };

  const priceField = (value: string, onChange: (v: string) => void, label = 'Preço') => (
    <TextField
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }}
    />
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box component="form" onSubmit={create} sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: 2 }}>
        <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
          Novo produto
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr auto' }, gap: 1.5, alignItems: 'start' }}>
          <TextField label="Nome" value={newDraft.name} onChange={(e) => setNewDraft({ ...newDraft, name: e.target.value })} slotProps={{ htmlInput: { maxLength: 120 } }} />
          {priceField(newDraft.price, (price) => setNewDraft({ ...newDraft, price }))}
          <TextField label="Estoque" value={newDraft.stock} onChange={(e) => setNewDraft({ ...newDraft, stock: e.target.value })} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          <Button type="submit" variant="contained" disabled={saving === 'new'} sx={{ height: 40 }}>
            {saving === 'new' ? 'Salvando…' : 'Cadastrar'}
          </Button>
        </Box>
      </Box>

      {message && (
        <Alert severity={message.kind} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Box sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: 2 }}>
        <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
          Produtos ({products?.length ?? '…'})
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {products?.map((product) => {
            const draft = drafts[product.id];
            if (!draft) return null;
            const set = (patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [product.id]: { ...draft, ...patch } }));
            return (
              <Box
                key={product.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr 1fr', md: '2fr 1fr 1fr auto' },
                  gap: 1.5,
                  alignItems: 'center',
                  pt: 1.5,
                  borderTop: `1px solid ${tokens.line}`,
                }}
              >
                <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                  <TextField label="Nome" fullWidth value={draft.name} onChange={(e) => set({ name: e.target.value })} slotProps={{ htmlInput: { maxLength: 120 } }} />
                </Box>
                {priceField(draft.price, (price) => set({ price }))}
                <TextField
                  label="Estoque"
                  value={draft.stock}
                  onChange={(e) => set({ stock: e.target.value })}
                  helperText={product.stock === 0 ? 'Esgotado na loja' : undefined}
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
                <Button variant="outlined" disabled={!isDirty(product) || saving === product.id} onClick={() => save(product)} sx={{ height: 40 }}>
                  {saving === product.id ? 'Salvando…' : 'Salvar'}
                </Button>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
