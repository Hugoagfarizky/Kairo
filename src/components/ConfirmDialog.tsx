import React, { useId } from 'react';
import { useModalDialog } from './useModalDialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Hapus',
  onCancel,
  onConfirm,
}) => {
  const titleId = useId();
  const dialogRef = useModalDialog(isOpen, onCancel);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
    >
      {isOpen && (
        <div
          className="bento-card rounded-[24px] w-[min(410px,90vw)] p-6"
          style={{ color: 'var(--text-primary)' }}
        >
          <h1 id={titleId} className="text-[16.5px] font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-[13px] mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {message}
          </p>
          <div className="flex items-center justify-end gap-2.5 mt-5">
            {/* Safe action receives autofocus per modern-web-guidance dialog accessibility */}
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              className="h-9 px-4 rounded-full text-[13px] font-medium"
              style={{
                background: 'var(--surface-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                dialogRef.current?.close();
              }}
              className="h-9 px-5 rounded-full text-[13px] font-semibold text-white"
              style={{ background: 'var(--danger)' }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
};
