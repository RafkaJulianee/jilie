export function LoadingState({ message = 'Memuat data...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-6 py-12 text-center shadow-[var(--jilie-shadow-soft)]"
    >
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#5B4BDB] border-t-transparent" aria-hidden="true" />
      <p className="text-sm text-[var(--jilie-text-muted)]">{message}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--jilie-error-border)] bg-[var(--jilie-error-bg)] px-4 py-3 text-sm text-[var(--jilie-error-text)]"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] rounded-full border border-[#B91C1C] px-4 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C]"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[var(--jilie-success-border)] bg-[var(--jilie-success-bg)] px-4 py-3 text-sm text-[var(--jilie-success-text)]"
    >
      {message}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-[24px] border border-dashed border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-6 py-10 text-center">
      <p className="text-base font-semibold text-[var(--jilie-text)]">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--jilie-text-muted)]">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#5B4BDB] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#4A3BC7] active:scale-[0.97]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function UserAvatar({ src, name, size = 'md' }) {
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-20 w-20 text-xl',
  };

  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={`Foto profil ${name || 'pengguna'}`}
        width={size === 'lg' ? 80 : size === 'md' ? 44 : 36}
        height={size === 'lg' ? 80 : size === 'md' ? 44 : 36}
        className={`${sizes[size]} shrink-0 rounded-full border border-[var(--jilie-border)] object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizes[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-[#5B4BDB]/35 bg-[var(--jilie-accent-soft-bg)] font-bold text-[var(--jilie-accent-soft-text)]`}
    >
      {initials}
    </span>
  );
}
