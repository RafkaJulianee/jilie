import { useEffect } from 'react';
import { CloseIcon } from '../icons/Icons';

export function Modal({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070E]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jilie-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className={`w-full ${maxWidth} rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-6 text-[var(--jilie-text)] shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-[var(--jilie-border)] pb-4">
          <div>
            <h2 id="jilie-modal-title" className="text-lg font-bold text-[var(--jilie-text)]">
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
