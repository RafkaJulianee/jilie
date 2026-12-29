import { useEffect, useId } from 'react';
import { CloseIcon } from '../icons/Icons';

export function Modal({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#04070E]/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
        className={`max-h-[90dvh] w-full overflow-y-auto ${maxWidth} rounded-t-[26px] border-t border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-5 pt-4 text-[var(--jilie-text)] shadow-2xl sm:rounded-[24px] sm:border sm:p-6`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--jilie-border-strong)] sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 border-b border-[var(--jilie-border)] pb-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[var(--jilie-text)]">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-[var(--jilie-text-muted)]">{description}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--jilie-border)] text-[var(--jilie-text-muted)] transition-colors hover:border-[#2563EB] hover:text-[var(--jilie-text)]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
