import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Shell({ children }) {
  const { user, logout } = useAuth();

  const navItems =
    user?.role === 'admin'
      ? [
          { to: '/admin', label: 'Overview' },
          { to: '/admin/users', label: 'Users' },
          { to: '/admin/domains', label: 'Domains' },
        ]
      : [{ to: '/user', label: 'My Domains' }];

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to={user?.role === 'admin' ? '/admin' : '/user'} className="font-semibold">
            Domain Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden text-sm text-slate-600 sm:block">
              {user?.name} ({user?.role})
            </div>
            <button
              type="button"
              className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
              onClick={logout}
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
        <aside className="rounded-2xl border bg-white p-3 shadow-soft">
          <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Navigation
          </div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
                end
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  );
}
