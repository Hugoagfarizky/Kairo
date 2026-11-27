import React, { useEffect, useId, useState } from 'react';
import { Download, FolderOpen, Moon, Sun, Upload, X } from 'lucide-react';
import { getStoragePath } from '../lib/storageClient';
import type { ThemeMode } from '../types/repo';
import { useModalDialog } from './useModalDialog';

interface SettingsModalProps {
  isOpen: boolean;
  displayName: string;
  theme: ThemeMode;
  onClose: () => void;
  onUpdateSettings: (patch: { displayName?: string; theme?: ThemeMode }) => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  displayName,
  theme,
  onClose,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  const titleId = useId();
  const dialogRef = useModalDialog(isOpen, onClose);
  const [nameDraft, setNameDraft] = useState(displayName);
  const [storagePath, setStoragePath] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setNameDraft(displayName);
    void getStoragePath().then(setStoragePath);
  }, [isOpen, displayName]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim() || 'Developer';
    onUpdateSettings({ displayName: trimmed });
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
    >
      {isOpen && (
        <div
          className="bento-card rounded-[28px] w-[min(480px,92vw)] overflow-hidden"
          style={{ color: 'var(--text-primary)' }}
        >
          <div
            className="px-6 py-4 flex items-center justify-between border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h1 id={titleId} className="text-[17px] font-bold tracking-tight">
              Pengaturan Aplikasi
            </h1>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Tutup pengaturan"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center"
              style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)' }}
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-6 flex flex-col gap-5">
            {/* Display Name */}
            <form onSubmit={handleSaveName} className="flex flex-col gap-2">
              <label htmlFor="settings-display-name" className="text-[12.5px] font-semibold">
                Nama Sapaan di Dashboard
              </label>
              <div className="flex gap-2">
                <input
                  id="settings-display-name"
                  type="text"
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="flex-1 h-10 px-4 rounded-2xl text-[13px] outline-none"
                  style={{
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <button
                  type="submit"
                  className="h-10 px-5 rounded-full text-[13px] font-semibold"
                  style={{
                    background: 'var(--accent-solid)',
                    color: 'var(--accent-solid-text)',
                  }}
                >
                  Simpan
                </button>
              </div>
            </form>

            {/* Theme Selection */}
            <div>
              <div className="text-[12.5px] font-semibold mb-2">Tema Tampilan</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className="h-11 px-4 rounded-2xl text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
                  style={
                    theme === 'light'
                      ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                      : {
                          background: 'var(--surface-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  <Sun size={16} />
                  <span>Mode Terang (Bento)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className="h-11 px-4 rounded-2xl text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
                  style={
                    theme === 'dark'
                      ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                      : {
                          background: 'var(--surface-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  <Moon size={16} />
                  <span>Mode Gelap</span>
                </button>
              </div>
            </div>

            {/* Backup & Restore */}
            <div
              className="pt-4 border-t flex flex-col gap-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-[12.5px] font-semibold">Cadangan Data (Backup JSON)</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="h-10 px-4 rounded-2xl text-[12.5px] font-medium inline-flex items-center justify-center gap-2"
                  style={{
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Download size={15} />
                  <span>Export Backup</span>
                </button>
                <button
                  type="button"
                  onClick={onImportBackup}
                  className="h-10 px-4 rounded-2xl text-[12.5px] font-medium inline-flex items-center justify-center gap-2"
                  style={{
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Upload size={15} />
                  <span>Import Backup</span>
                </button>
              </div>
              {storagePath && (
                <div
                  className="mt-1 rounded-xl px-3 py-2 text-[11px] flex items-start gap-2 break-all"
                  style={{ background: 'var(--surface-subtle)', color: 'var(--text-secondary)' }}
                >
                  <FolderOpen size={14} className="shrink-0 mt-0.5" />
                  <span>Lokasi data lokal: {storagePath}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};
