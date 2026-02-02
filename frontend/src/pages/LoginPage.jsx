import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

export default function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ type: 'info', message: '' });

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/user'} replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setToast({ type: 'info', message: '' });

    if (!email || !password) {
      setToast({ type: 'error', message: 'Email and password are required.' });
      return;
    }

    try {
      setSubmitting(true);
      await login(email, password);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center px-4">
        <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="text-white">
            <div className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">
              Role-Based Domain Management
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Manage users. Assign domains. Control access.
            </h1>
            <p className="mt-3 max-w-md text-white/70">
              Admins can create users, manage domains, and assign multiple domains. Users get read-only access to
              their assigned domains.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
            <h2 className="text-lg font-semibold">Sign in</h2>
            <p className="mt-1 text-sm text-slate-600">Use your credentials to access the dashboard.</p>

            <div className="mt-4">
              <Toast type={toast.type} message={toast.message} onClose={() => setToast({ type: 'info', message: '' })} />
            </div>

            <form className="mt-4 space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="text-sm font-medium">Email</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-slate-900"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Password</label>
                <div className="relative mt-1">
                  <input
                    className="w-full rounded-xl border px-3 py-2 pr-20 outline-none focus:ring-2 focus:ring-slate-900"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-2 my-auto rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>

              <div className="text-xs text-slate-500">
                
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
