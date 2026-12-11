export default function UiStateBanner({
  variant = 'loading',
  message,
  onRetry,
}) {
  if (variant === 'loading') {
    return (
      <div
        role="status" className="row"
      >
        <span className="badge" />
        <span>{message || 'Chargement en cours...'}</span>
      </div>
    );
  }

  if (variant === 'empty') {
    return (
      <div className="muted">
        {message || 'Aucun élément à afficher.'}
      </div>
    );
  }

  if (variant === 'success') {
    return (
      <div
        role="status"
      >
        {message || 'Opération confirmée.'}
      </div>
    );
  }

  return (
    <div
      role="alert" className="error-text"
    >
      <span>{message || 'Une erreur est survenue.'}</span>
      {typeof onRetry === 'function' && (
        <button
          type="button"
          onClick={onRetry}
        >
          Réessayer
        </button>
      )}
    </div>
  );
}