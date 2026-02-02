import React from 'react';

export default function Toast({ type = 'info', message, onClose, durationMs = 4500 }) {
  if (!message) return null;

  React.useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => {
      onClose?.();
    }, durationMs);
    return () => clearTimeout(t);
  }, [message, durationMs, onClose]);

  const styles =
    type === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : type === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
        : 'border-slate-200 bg-white text-slate-800';

  return (
    <div className={`w-full rounded-2xl border px-4 py-3 shadow-soft ${styles}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="text-sm leading-relaxed">{message}</div>
        <button
          type="button"
          className="text-sm text-slate-500 hover:text-slate-800"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
}
