import React, { useState, useEffect, useCallback, useRef } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface FieldConfig {
  name: string;
  placeholder: string;
  type: 'text' | 'email' | 'number' | 'date' | string;
}

interface CrudProps {
  title: string;
  endpoint: string;
  fields: FieldConfig[];
  isAdmin: boolean;
}

type RecordItem = Record<string, unknown> & { id: number };

// ─── Security: Sanitize display values ───────────────────────────────────────
function sanitizeValue(val: unknown): string {
  if (val === null || val === undefined) return '—';
  // Prevent XSS by converting to string safely; React escapes this in JSX anyway.
  return String(val);
}

// ─── Notification ─────────────────────────────────────────────────────────────
type NotifType = 'success' | 'error' | 'info';
interface Notif { id: number; type: NotifType; message: string }

function useNotifications() {
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const counter = useRef(0);

  const push = useCallback((type: NotifType, message: string) => {
    const id = ++counter.current;
    setNotifs(prev => [...prev, { id, type, message }]);
    setTimeout(() => setNotifs(prev => prev.filter(n => n.id !== id)), 3500);
  }, []);

  return { notifs, push };
}

// ─── API helper ───────────────────────────────────────────────────────────────
async function apiFetch(url: string, options?: RequestInit) {
  // Get CSRF token from cookie (for Django)
  const csrfToken = document.cookie
    .split('; ')
    .find(row => row.startsWith('csrftoken='))
    ?.split('=')[1] ?? '';

  const res = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
      ...(options?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text.slice(0, 120)}`);
  }

  // 204 No Content
  if (res.status === 204) return null;
  return res.json() as Promise<unknown>;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function DynamicCrud({ title, endpoint, fields, isAdmin }: CrudProps) {
  const [dataList, setDataList] = useState<RecordItem[]>([]);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const { notifs, push } = useNotifications();

  const emptyForm = useCallback(() => {
    return Object.fromEntries(fields.map(f => [f.name, '']));
  }, [fields]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(endpoint);
      if (Array.isArray(data)) setDataList(data as RecordItem[]);
    } catch (err) {
      push('error', `Failed to load ${title}: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, title, push]);

  useEffect(() => {
    setFormData(emptyForm());
    setEditingId(null);
    fetchData();
  }, [endpoint]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      push('info', 'Only Admins can add or update records.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await apiFetch(`${endpoint}${editingId}/`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
        push('success', `${title} record updated.`);
        setEditingId(null);
      } else {
        await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        push('success', `${title} record created.`);
      }
      setFormData(emptyForm());
      await fetchData();
    } catch (err) {
      push('error', `Save failed: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = useCallback((item: RecordItem) => {
    const patch = Object.fromEntries(
      fields.map(f => [f.name, String(item[f.name] ?? '')])
    );
    setFormData(patch);
    setEditingId(item.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [fields]);

  const handleDelete = async (id: number) => {
    if (!isAdmin) {
      push('info', 'Only Admins can delete records.');
      return;
    }
    try {
      await apiFetch(`${endpoint}${id}/`, { method: 'DELETE' });
      setDataList(prev => prev.filter(item => item.id !== id));
      push('success', 'Record deleted.');
    } catch (err) {
      push('error', `Delete failed: ${(err as Error).message}`);
    } finally {
      setDeleteConfirm(null);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData(emptyForm());
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="relative space-y-6">
      {/* Notifications */}
      <div className="fixed right-5 top-5 z-50 flex flex-col gap-2">
        {notifs.map(n => (
          <div
            key={n.id}
            className={`
              flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-xl
              transition-all duration-300 animate-in slide-in-from-right-4
              ${n.type === 'success' ? 'border-emerald-800 bg-emerald-950 text-emerald-300' : ''}
              ${n.type === 'error'   ? 'border-red-800 bg-red-950 text-red-300' : ''}
              ${n.type === 'info'    ? 'border-blue-800 bg-blue-950 text-blue-300' : ''}
            `}
          >
            <span>
              {n.type === 'success' ? '✓' : n.type === 'error' ? '✕' : 'ℹ'}
            </span>
            {n.message}
          </div>
        ))}
      </div>

      {/* Form Card — only visible to Admins */}
      {isAdmin && (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">
              {editingId !== null ? `Editing Record #${editingId}` : `Add ${title}`}
            </h2>
            {editingId !== null && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-300 transition-colors"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-wrap gap-3">
            {fields.map(field => (
              <input
                key={field.name}
                type={field.type}
                name={field.name}
                placeholder={field.placeholder}
                value={formData[field.name] ?? ''}
                onChange={handleInputChange}
                required
                autoComplete="off"
                className="
                  min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-slate-800
                  px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500
                  outline-none ring-offset-slate-900
                  transition-colors duration-150
                  focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/40
                "
              />
            ))}
            <button
              type="submit"
              disabled={submitting}
              className="
                rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white
                shadow-lg shadow-indigo-900/40 transition-all duration-150
                hover:bg-indigo-500 active:scale-95
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving…
                </span>
              ) : editingId !== null ? 'Update' : 'Add'}
            </button>
          </form>
        </div>
      )}

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-lg">
        {/* Card header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <span className="text-sm font-medium text-slate-300">
            {loading ? 'Loading…' : `${dataList.length} record${dataList.length !== 1 ? 's' : ''}`}
          </span>
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 disabled:opacity-40"
          >
            <svg className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  ID
                </th>
                {fields.map(f => (
                  <th key={f.name} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {f.placeholder}
                  </th>
                ))}
                {isAdmin && (
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={fields.length + (isAdmin ? 2 : 1)} className="py-12 text-center text-slate-600">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-700 border-t-indigo-500" />
                      Loading records…
                    </span>
                  </td>
                </tr>
              ) : dataList.length === 0 ? (
                <tr>
                  <td colSpan={fields.length + (isAdmin ? 2 : 1)} className="py-16 text-center">
                    <p className="text-sm text-slate-600">No records found</p>
                    {isAdmin && <p className="mt-1 text-xs text-slate-700">Use the form above to add one.</p>}
                  </td>
                </tr>
              ) : (
                dataList.map(item => (
                  <tr
                    key={item.id}
                    className="group transition-colors duration-100 hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      {item.id}
                    </td>
                    {fields.map(f => (
                      <td key={f.name} className="px-5 py-3.5 text-slate-300">
                        {sanitizeValue(item[f.name])}
                      </td>
                    ))}
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right">
                        {deleteConfirm === item.id ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="text-xs text-slate-500">Confirm?</span>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="rounded-md bg-red-900/70 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-900 transition-colors"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-300 transition-colors"
                            >
                              No
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                              onClick={() => handleEdit(item)}
                              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-indigo-700 hover:bg-indigo-950/50 hover:text-indigo-300 transition-all"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(item.id)}
                              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-red-800 hover:bg-red-950/50 hover:text-red-400 transition-all"
                            >
                              Delete
                            </button>
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}