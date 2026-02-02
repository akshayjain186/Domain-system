import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import Spinner from '../../components/Spinner';
import Toast from '../../components/Toast';

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">{title}</div>
          <button type="button" className="text-sm text-slate-500" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export default function AdminDomainsPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [domains, setDomains] = useState([]);
  const [toast, setToast] = useState({ type: 'info', message: '' });

  const [form, setForm] = useState({ domain_name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editDomain, setEditDomain] = useState(null);
  const [editForm, setEditForm] = useState({ domain_name: '', description: '' });
  const [editSaving, setEditSaving] = useState(false);

  const refresh = async () => {
    setToast({ type: 'info', message: '' });
    setLoading(true);
    try {
      const d = await apiFetch('/api/domains', { token });
      setDomains(
        (d.domains || []).map((x) => ({
          ...x,
          id: Number(x.id),
        }))
      );
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const onCreate = async (e) => {
    e.preventDefault();
    setToast({ type: 'info', message: '' });

    if (!form.domain_name) {
      setToast({ type: 'error', message: 'Domain name is required.' });
      return;
    }

    try {
      setSaving(true);
      await apiFetch('/api/domains', { method: 'POST', token, body: form });
      setForm({ domain_name: '', description: '' });
      await refresh();
      setToast({ type: 'success', message: 'Domain created.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!confirm('Delete this domain?')) return;
    setToast({ type: 'info', message: '' });
    try {
      await apiFetch(`/api/domains/${id}`, { method: 'DELETE', token });
      await refresh();
      setToast({ type: 'success', message: 'Domain deleted.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  const openEdit = (d) => {
    setToast({ type: 'info', message: '' });
    setEditDomain(d);
    setEditForm({ domain_name: d.domain_name || '', description: d.description || '' });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editDomain) return;
    setToast({ type: 'info', message: '' });
    try {
      setEditSaving(true);
      await apiFetch(`/api/domains/${editDomain.id}`, {
        method: 'PUT',
        token,
        body: { domain_name: editForm.domain_name, description: editForm.description },
      });
      await refresh();
      setToast({ type: 'success', message: 'Domain updated.' });
      setEditOpen(false);
      setEditDomain(null);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-semibold">Domains</h1>
        <p className="mt-1 text-sm text-slate-600">Create and delete domains (admin only).</p>
      </div>

      <div className="mb-4">
        <Toast type={toast.type} message={toast.message} onClose={() => setToast({ type: 'info', message: '' })} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 shadow-soft">
          <div className="text-sm font-semibold">Create Domain</div>
          <form className="mt-3 space-y-3" onSubmit={onCreate}>
            <div>
              <label className="text-sm font-medium">Domain name</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2"
                value={form.domain_name}
                onChange={(e) => setForm((p) => ({ ...p, domain_name: e.target.value }))}
                placeholder="example.com"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <textarea
                className="mt-1 w-full rounded-xl border px-3 py-2"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Creating…' : 'Create'}
            </button>
          </form>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">All Domains</div>
              <div className="text-xs text-slate-500">Used for user assignments</div>
            </div>
            <button
              type="button"
              className="rounded-xl border px-3 py-2 text-sm hover:bg-slate-50"
              onClick={refresh}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="mt-4">
              <Spinner />
            </div>
          ) : (
            <div className="mt-4 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500">
                  <tr>
                    <th className="py-2">Domain</th>
                    <th className="py-2">Description</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody>
                  {domains.map((d) => (
                    <tr key={d.id} className="border-t">
                      <td className="py-2 font-medium">{d.domain_name}</td>
                      <td className="py-2 text-slate-600">{d.description || '—'}</td>
                      <td className="py-2">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className="rounded-lg border px-2.5 py-1 text-xs hover:bg-slate-50"
                            onClick={() => openEdit(d)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-100"
                            onClick={() => onDelete(d.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={editOpen}
        title={editDomain ? `Edit ${editDomain.domain_name}` : 'Edit domain'}
        onClose={() => {
          setEditOpen(false);
          setEditDomain(null);
        }}
      >
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Domain name</label>
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={editForm.domain_name}
              onChange={(e) => setEditForm((p) => ({ ...p, domain_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={editSaving}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              onClick={saveEdit}
            >
              {editSaving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
