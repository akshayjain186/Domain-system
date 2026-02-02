import React, { useEffect, useMemo, useState } from 'react';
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

export default function AdminUsersPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [toast, setToast] = useState({ type: 'info', message: '' });

  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [saving, setSaving] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user', password: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignUser, setAssignUser] = useState(null);
  const [assignSelected, setAssignSelected] = useState(new Set());
  const [assignSaving, setAssignSaving] = useState(false);

  const refresh = async () => {
    setToast({ type: 'info', message: '' });
    setLoading(true);
    try {
      const [u, d] = await Promise.all([
        apiFetch('/api/users', { token }),
        apiFetch('/api/domains', { token }),
      ]);
      setUsers(
        (u.users || []).map((x) => ({
          ...x,
          id: Number(x.id),
        }))
      );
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

  const domainsById = useMemo(() => {
    const map = new Map();
    for (const d of domains) map.set(d.id, d);
    return map;
  }, [domains]);

  const onCreate = async (e) => {
    e.preventDefault();
    setToast({ type: 'info', message: '' });

    if (!createForm.name || !createForm.email || !createForm.password) {
      setToast({ type: 'error', message: 'Name, email, and password are required.' });
      return;
    }

    try {
      setSaving(true);
      await apiFetch('/api/users', { method: 'POST', token, body: createForm });
      setCreateForm({ name: '', email: '', password: '', role: 'user' });
      await refresh();
      setToast({ type: 'success', message: 'User created.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!confirm('Delete this user?')) return;
    setToast({ type: 'info', message: '' });
    try {
      await apiFetch(`/api/users/${id}`, { method: 'DELETE', token });
      await refresh();
      setToast({ type: 'success', message: 'User deleted.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  };

  const openEdit = (u) => {
    setToast({ type: 'info', message: '' });
    setEditUser(u);
    setEditForm({
      name: u.name || '',
      email: u.email || '',
      role: u.role || 'user',
      password: '',
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editUser) return;
    setToast({ type: 'info', message: '' });
    try {
      setEditSaving(true);

      const body = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
      };
      if (editForm.password) body.password = editForm.password;

      await apiFetch(`/api/users/${editUser.id}`, { method: 'PUT', token, body });
      await refresh();
      setToast({ type: 'success', message: 'User updated.' });
      setEditOpen(false);
      setEditUser(null);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setEditSaving(false);
    }
  };

  const openAssign = async (u) => {
    setToast({ type: 'info', message: '' });
    setAssignUser(u);
    setAssignOpen(true);
    try {
      const data = await apiFetch(`/api/users/${u.id}/domains`, { token });
      setAssignSelected(new Set((data.domains || []).map((x) => Number(x.id))));
    } catch (err) {
      setToast({ type: 'error', message: err.message });
      setAssignSelected(new Set());
    }
  };

  const toggleDomain = (domainId) => {
    setAssignSelected((prev) => {
      const next = new Set(prev);
      if (next.has(domainId)) next.delete(domainId);
      else next.add(domainId);
      return next;
    });
  };

  const saveAssign = async () => {
    if (!assignUser) return;
    setToast({ type: 'info', message: '' });
    try {
      setAssignSaving(true);
      await apiFetch(`/api/users/${assignUser.id}/domains`, {
        method: 'PUT',
        token,
        body: { domainIds: Array.from(assignSelected).map((x) => Number(x)) },
      });
      setToast({ type: 'success', message: 'Domains assigned.' });
      setAssignOpen(false);
      setAssignUser(null);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setAssignSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-semibold">Users</h1>
        <p className="mt-1 text-sm text-slate-600">Create users and assign domains.</p>
      </div>

      <div className="mb-4">
        <Toast type={toast.type} message={toast.message} onClose={() => setToast({ type: 'info', message: '' })} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 shadow-soft">
          <div className="text-sm font-semibold">Create User</div>
          <form className="mt-3 space-y-3" onSubmit={onCreate}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Name</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Role</label>
                <select
                  className="mt-1 w-full rounded-xl border px-3 py-2"
                  value={createForm.role}
                  onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2"
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Password</label>
              <div className="relative mt-1">
                <input
                  className="w-full rounded-xl border px-3 py-2 pr-20"
                  type={showCreatePassword ? 'text' : 'password'}
                  value={createForm.password}
                  onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 my-auto rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  onClick={() => setShowCreatePassword((v) => !v)}
                >
                  {showCreatePassword ? 'Hide' : 'Show'}
                </button>
              </div>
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
              <div className="text-sm font-semibold">All Users</div>
              <div className="text-xs text-slate-500">Manage and assign domains</div>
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
                    <th className="py-2">Name</th>
                    <th className="py-2">Email</th>
                    <th className="py-2">Role</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t">
                      <td className="py-2 font-medium">{u.name}</td>
                      <td className="py-2 text-slate-600">{u.email}</td>
                      <td className="py-2">
                        <span className="rounded-full border px-2 py-0.5 text-xs">{u.role}</span>
                      </td>
                      <td className="py-2">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className="rounded-lg border px-2.5 py-1 text-xs hover:bg-slate-50"
                            onClick={() => openEdit(u)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border px-2.5 py-1 text-xs hover:bg-slate-50"
                            onClick={() => openAssign(u)}
                          >
                            Assign domains
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-100"
                            onClick={() => onDelete(u.id)}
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
        title={editUser ? `Edit ${editUser.name}` : 'Edit user'}
        onClose={() => {
          setEditOpen(false);
          setEditUser(null);
        }}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium">Name</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2"
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Role</label>
              <select
                className="mt-1 w-full rounded-xl border px-3 py-2"
                value={editForm.role}
                onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Email</label>
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm font-medium">New password (optional)</label>
            <div className="relative mt-1">
              <input
                className="w-full rounded-xl border px-3 py-2 pr-20"
                type={showEditPassword ? 'text' : 'password'}
                value={editForm.password}
                onChange={(e) => setEditForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Leave blank to keep current"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-2 my-auto rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                onClick={() => setShowEditPassword((v) => !v)}
              >
                {showEditPassword ? 'Hide' : 'Show'}
              </button>
            </div>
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

      <Modal
        open={assignOpen}
        title={assignUser ? `Assign domains to ${assignUser.name}` : 'Assign domains'}
        onClose={() => {
          setAssignOpen(false);
          setAssignUser(null);
        }}
      >
        <div className="space-y-3">
          <div className="text-sm text-slate-600">Select one or more domains.</div>
          <div className="max-h-64 overflow-auto rounded-xl border p-3">
            {domains.length === 0 ? (
              <div className="text-sm text-slate-500">No domains created yet.</div>
            ) : (
              <div className="space-y-2">
                {domains.map((d) => (
                  <label key={d.id} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={assignSelected.has(Number(d.id))}
                      onChange={() => toggleDomain(Number(d.id))}
                      className="mt-1"
                    />
                    <div>
                      <div className="text-sm font-medium">{d.domain_name}</div>
                      <div className="text-xs text-slate-500">{d.description || '—'}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Selected: {assignSelected.size}{' '}
              {assignSelected.size === 1 ? 'domain' : 'domains'}
            </div>
            <button
              type="button"
              disabled={assignSaving}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              onClick={saveAssign}
            >
              {assignSaving ? 'Saving…' : 'Save'}
            </button>
          </div>

          <div className="hidden">
            {Array.from(assignSelected).map((id) => domainsById.get(id)?.domain_name).join(',')}
          </div>
        </div>
      </Modal>
    </div>
  );
}
