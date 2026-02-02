import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import Spinner from '../../components/Spinner';

function StatCard({ title, value, subtitle }) {
  return (
    <div className="rounded-2xl border bg-white p-5 shadow-soft">
      <div className="text-sm text-slate-500">{title}</div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
      <div className="mt-2 text-sm text-slate-600">{subtitle}</div>
    </div>
  );
}

export default function AdminOverview() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ users: 0, domains: 0 });

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        const [u, d] = await Promise.all([
          apiFetch('/api/users', { token }),
          apiFetch('/api/domains', { token }),
        ]);
        setStats({ users: u.users.length, domains: d.domains.length });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [token]);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">Quick overview of your workspace.</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard title="Total Users" value={stats.users} subtitle="Create, update, delete users" />
          <StatCard title="Total Domains" value={stats.domains} subtitle="Manage domains and assignments" />
        </div>
      )}

      <div className="mt-6 rounded-2xl border bg-white p-5 shadow-soft">
        <div className="text-sm font-semibold">Recommended next steps</div>
        <div className="mt-2 text-sm text-slate-600">
          Create users, then create domains, and assign domains to users from the Users page.
        </div>
      </div>
    </div>
  );
}
