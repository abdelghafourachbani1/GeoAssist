export default function UiStateBanner({
  variant = 'loading',
  message,
  onRetry,
}) {
  if (variant === 'loading') {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm text-slate-300"
      >
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-sky-400" />
        <span>{message || 'Chargement en cours...'}</span>
      </div>
    );
  }

  if (variant === 'empty') {
    return (
      <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/40 px-4 py-6 text-center text-sm text-slate-400">
        {message || 'Aucun élément à afficher.'}
      </div>
    );
  }

  if (variant === 'success') {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
      >
        {message || 'Opération confirmée.'}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
    >
      <span>{message || 'Une erreur est survenue.'}</span>
      {typeof onRetry === 'function' && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
        >
          Réessayer
        </button>
      )}
    </div>
  );
}