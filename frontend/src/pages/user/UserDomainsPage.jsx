import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import Spinner from '../../components/Spinner';
import Toast from '../../components/Toast';

export default function UserDomainsPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [domains, setDomains] = useState([]);
  const [toast, setToast] = useState({ type: 'info', message: '' });

  useEffect(() => {
    const run = async () => {
      setToast({ type: 'info', message: '' });
      try {
        setLoading(true);
        const data = await apiFetch('/api/domains/me/assigned', { token });
        setDomains(data.domains);
      } catch (err) {
        setToast({ type: 'error', message: err.message });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [token]);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-semibold">My Assigned Domains</h1>
        <p className="mt-1 text-sm text-slate-600">Read-only access.</p>
      </div>

      <div className="mb-4">
        <Toast type={toast.type} message={toast.message} onClose={() => setToast({ type: 'info', message: '' })} />
      </div>

      {loading ? (
        <Spinner />
      ) : domains.length === 0 ? (
        <div className="rounded-2xl border bg-white p-5 shadow-soft">
          <div className="text-sm font-semibold">No domains assigned</div>
          <div className="mt-2 text-sm text-slate-600">Ask your admin to assign domains to your account.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {domains.map((d) => (
            <div key={d.id} className="rounded-2xl border bg-white p-5 shadow-soft">
              <div className="text-sm font-semibold">{d.domain_name}</div>
              <div className="mt-2 text-sm text-slate-600">{d.description || '—'}</div>
              <div className="mt-4 text-xs text-slate-500">Read-only</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
