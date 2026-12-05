import { useEffect } from 'react';
import { X } from 'lucide-react';

// On phones the modal fills the screen, so nothing gets cut off or pushed out of view.
// On larger screens it becomes a centred dialog.
export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg', align = 'center' }) {
  useEffect(() => {
    if (!open) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-black/40 sm:items-center sm:justify-center sm:p-4 ${align === 'top' ? 'items-start px-3 pt-8' : ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex w-full flex-col bg-white sm:max-h-[90vh] sm:rounded-xl sm:shadow-xl ${maxWidth} ${align === 'top' ? 'max-h-[85dvh] rounded-xl sm:h-auto' : 'h-[100dvh] sm:h-auto'}`}
      >
        <div className="flex flex-shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4">
          <h2 className="pr-4 text-base font-semibold text-neutral-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
