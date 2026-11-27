import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import type { CreateRepoInput, ItemKind, ProjectStatus, RepoEntry, UpdateRepoInput } from '../types/repo';
import { useModalDialog } from './useModalDialog';

interface RepoFormModalProps {
  isOpen: boolean;
  defaultKind: ItemKind;
  editingEntry: RepoEntry | null;
  onClose: () => void;
  onCreate: (input: CreateRepoInput) => void;
  onUpdate: (id: string, patch: UpdateRepoInput) => void;
}

export const RepoFormModal: React.FC<RepoFormModalProps> = ({
  isOpen,
  defaultKind,
  editingEntry,
  onClose,
  onCreate,
  onUpdate,
}) => {
  const titleId = useId();
  const dialogRef = useModalDialog(isOpen, onClose);

  const [kind, setKind] = useState<ItemKind>(defaultKind);
  const [name, setName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('unfinished');
  const [checklistText, setChecklistText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setKind(editingEntry.kind);
      setName(editingEntry.name);
      setRepoUrl(editingEntry.repoUrl ?? '');
      setDescription(editingEntry.description);
      setStatus(editingEntry.status);
      setChecklistText('');
    } else {
      setKind(defaultKind);
      setName('');
      setRepoUrl('');
      setDescription('');
      setStatus('unfinished');
      setChecklistText('');
    }
  }, [isOpen, defaultKind, editingEntry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingEntry) {
      onUpdate(editingEntry.id, {
        name,
        repoUrl,
        description,
        status: editingEntry.kind === 'project' ? status : 'unfinished',
      });
    } else {
      const initialChecklist = checklistText
        .split('\n')
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);
      onCreate({
        kind,
        name,
        repoUrl,
        description,
        status: kind === 'project' ? status : 'unfinished',
        initialChecklist,
      });
    }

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
          className="bento-card rounded-[28px] w-[min(520px,92vw)] overflow-hidden"
          style={{ color: 'var(--text-primary)' }}
        >
          <div
            className="px-6 py-4 flex items-center justify-between border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h1 id={titleId} className="text-[17px] font-bold tracking-tight">
              {editingEntry
                ? editingEntry.kind === 'plan'
                  ? 'Edit Rencana Repo'
                  : 'Edit Project Repo'
                : kind === 'plan'
                  ? 'Tambah Rencana Repo Baru'
                  : 'Tambah Project Repo Baru'}
            </h1>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Tutup form"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:opacity-75"
              style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)' }}
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
            {/* Kind Switcher (only when creating new) */}
            {!editingEntry && (
              <div
                className="grid grid-cols-2 gap-1.5 p-1 rounded-full"
                style={{ background: 'var(--surface-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setKind('project')}
                  className="h-9 rounded-full text-[13px] font-semibold transition-colors"
                  style={
                    kind === 'project'
                      ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  Project Repo
                </button>
                <button
                  type="button"
                  onClick={() => setKind('plan')}
                  className="h-9 rounded-full text-[13px] font-semibold transition-colors"
                  style={
                    kind === 'plan'
                      ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  Rencana Repo
                </button>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold mb-1.5" htmlFor="repo-name-input">
                {kind === 'plan' ? 'Nama / Ide Repo *' : 'Nama Repo GitHub *'}
              </label>
              <input
                id="repo-name-input"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={kind === 'plan' ? 'Contoh: expense-tracker-mobile' : 'Contoh: pos-kasir-desktop'}
                className="w-full h-10 px-4 rounded-2xl text-[13.5px] outline-none"
                style={{
                  background: 'var(--surface-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            {kind === 'project' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1.5" htmlFor="repo-url-input">
                    Link GitHub (Opsional)
                  </label>
                  <input
                    id="repo-url-input"
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/user/repo"
                    className="w-full h-10 px-4 rounded-2xl text-[13px] outline-none"
                    style={{
                      background: 'var(--surface-subtle)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>

                <div>
                  <label
                    className="block text-[12px] font-semibold mb-1.5"
                    htmlFor="repo-status-select"
                  >
                    Status Pengerjaan
                  </label>
                  <select
                    id="repo-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full h-10 px-3.5 rounded-2xl text-[13px] outline-none cursor-pointer"
                    style={{
                      background: 'var(--surface-subtle)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <option value="unfinished">Belum Selesai</option>
                    <option value="completed">Selesai</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold mb-1.5" htmlFor="repo-desc-input">
                {kind === 'plan' ? 'Deskripsi Singkat Ide' : 'Catatan / Terakhir Sampai Mana'}
              </label>
              <textarea
                id="repo-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  kind === 'plan'
                    ? 'Jelaskan konsep repo yang ingin Anda buat nanti...'
                    : 'Contoh: Tinggal selesaikan halaman laporan & deploy...'
                }
                className="w-full px-4 py-2.5 rounded-2xl text-[13px] outline-none resize-none"
                style={{
                  background: 'var(--surface-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            {!editingEntry && (
              <div>
                <label
                  className="block text-[12px] font-semibold mb-1.5"
                  htmlFor="repo-checklist-input"
                >
                  {kind === 'plan'
                    ? 'Checklist Rencana Fitur (Opsional, 1 per baris)'
                    : 'Checklist Sub-Task Awal (Opsional, 1 per baris)'}
                </label>
                <textarea
                  id="repo-checklist-input"
                  rows={3}
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  placeholder={'Setup database\nHalaman login\nExport PDF'}
                  className="w-full px-4 py-2.5 rounded-2xl text-[13px] outline-none resize-none"
                  style={{
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="h-10 px-5 rounded-full text-[13px] font-medium"
                style={{
                  background: 'var(--surface-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="h-10 px-6 rounded-full text-[13px] font-semibold disabled:opacity-40"
                style={{
                  background: 'var(--accent-solid)',
                  color: 'var(--accent-solid-text)',
                }}
              >
                {editingEntry ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
};
