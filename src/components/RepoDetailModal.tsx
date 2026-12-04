import React, { useEffect, useId, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { getChecklistProgress } from '../lib/repoStore';
import type { RepoEntry } from '../types/repo';
import { RingProgress } from './CircularProgress';
import { useModalDialog } from './useModalDialog';

interface RepoDetailModalProps {
  entry: RepoEntry | null;
  onClose: () => void;
  onEdit: (entry: RepoEntry) => void;
  onDelete: (entry: RepoEntry) => void;
  onToggleStatus: (id: string) => void;
  onTogglePin: (id: string) => void;
  onPromotePlan: (id: string) => void;
  onUpdateDescription: (id: string, description: string) => void;
  onAddChecklistItem: (repoId: string, title: string) => void;
  onToggleChecklistItem: (repoId: string, itemId: string) => void;
  onUpdateChecklistItemTitle: (repoId: string, itemId: string, title: string) => void;
  onDeleteChecklistItem: (repoId: string, itemId: string) => void;
  onOpenUrl: (url: string) => void;
}

export const RepoDetailModal: React.FC<RepoDetailModalProps> = ({
  entry,
  onClose,
  onEdit,
  onDelete,
  onToggleStatus,
  onTogglePin,
  onPromotePlan,
  onUpdateDescription,
  onAddChecklistItem,
  onToggleChecklistItem,
  onUpdateChecklistItemTitle,
  onDeleteChecklistItem,
  onOpenUrl,
}) => {
  const titleId = useId();
  const dialogRef = useModalDialog(Boolean(entry), onClose);

  const [newTask, setNewTask] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  useEffect(() => {
    if (entry) {
      setNotesDraft(entry.description);
      setNewTask('');
      setEditingItemId(null);
      setEditingText('');
    }
  }, [entry?.id]);

  useEffect(() => {
    if (entry && entry.description !== notesDraft && document.activeElement?.id !== 'repo-notes-textarea') {
      setNotesDraft(entry.description);
    }
  }, [entry?.description]);

  const progress = entry ? getChecklistProgress(entry) : null;
  const isProject = entry?.kind === 'project';
  const isDone = isProject && entry?.status === 'completed';
  const allTasksComplete =
    Boolean(isProject && !isDone && progress && progress.total > 0 && progress.completed === progress.total);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry || !newTask.trim()) return;
    onAddChecklistItem(entry.id, newTask);
    setNewTask('');
  };

  const handleSaveInlineEdit = (itemId: string) => {
    if (!entry) return;
    if (editingText.trim()) {
      onUpdateChecklistItemTitle(entry.id, itemId, editingText);
    }
    setEditingItemId(null);
    setEditingText('');
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
    >
      {entry && progress && (
        <div
          className="bento-card rounded-[28px] w-[min(680px,92vw)] max-h-[86vh] flex flex-col overflow-hidden"
          style={{ color: 'var(--text-primary)' }}
        >
          {/* Dark Header Banner matching Bento Hero Aesthetic */}
          <div className="bento-hero px-6 py-5 flex items-start justify-between gap-4 rounded-t-[28px]">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                  style={{
                    background:
                      entry.kind === 'plan'
                        ? 'rgba(255,255,255,0.14)'
                        : isDone
                          ? 'rgba(52,211,153,0.18)'
                          : 'var(--hero-unfinished-bg)',
                    color:
                      entry.kind === 'plan'
                        ? '#F8F9FB'
                        : isDone
                          ? '#6ee7b7'
                          : 'var(--hero-unfinished-text)',
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background:
                        entry.kind === 'plan' ? '#F8F9FB' : isDone ? '#34d399' : 'var(--hero-unfinished-dot)',
                    }}
                  />
                  {entry.kind === 'plan'
                    ? 'Rencana Repo'
                    : isDone
                      ? 'Project Selesai'
                      : 'Project Belum Selesai'}
                </span>

                {entry.repoUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenUrl(entry.repoUrl!)}
                    className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    style={{ color: '#F8F9FB' }}
                    title={entry.repoUrl}
                  >
                    <ExternalLink size={11} />
                    <span>Buka GitHub</span>
                  </button>
                )}
              </div>

              <h1 id={titleId} className="text-[20px] font-bold tracking-tight leading-snug break-words">
                {entry.name}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <RingProgress
                percent={progress.percent}
                label={progress.total > 0 ? `${progress.completed}/${progress.total}` : isDone ? '✓' : '0/0'}
                size={46}
                strokeWidth={3.5}
                variant="on-dark"
              />
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Tutup detail"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
                style={{ color: '#F8F9FB' }}
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Action Bar */}
          <div
            className="px-6 py-3 flex flex-wrap items-center justify-between gap-2 border-b"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-subtle)' }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {isProject ? (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleStatus(entry.id)}
                    className="h-9 px-4 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-transform active:scale-95"
                    style={{
                      background: 'var(--accent-solid)',
                      color: 'var(--accent-solid-text)',
                    }}
                  >
                    {isDone ? <RotateCcw size={14} /> : <Check size={14} />}
                    <span>{isDone ? 'Tandai Belum Selesai' : 'Tandai Selesai'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTogglePin(entry.id)}
                    className="h-9 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5"
                    style={{
                      background: entry.pinned ? 'var(--surface-hero)' : 'var(--surface-card)',
                      color: entry.pinned ? '#FFFFFF' : 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <Pin size={13} />
                    <span>{entry.pinned ? 'Dipin di Dashboard' : 'Pin Fokus Dashboard'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onPromotePlan(entry.id)}
                  className="h-9 px-4 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-transform active:scale-95"
                  style={{
                    background: 'var(--accent-solid)',
                    color: 'var(--accent-solid-text)',
                  }}
                >
                  <Play size={13} fill="currentColor" />
                  <span>Mulai Kerjakan jadi Project Repo</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(entry)}
                className="h-8 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5"
                style={{
                  background: 'var(--surface-card)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Pencil size={13} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(entry)}
                className="h-8 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5"
                style={{
                  background: 'var(--surface-card)',
                  color: 'var(--danger)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Trash2 size={13} />
                <span>Hapus</span>
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 overflow-y-auto bento-scroll flex flex-col gap-5">
            {/* Banner suggestion when all checklist items are done */}
            {allTasksComplete && (
              <div
                className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                style={{
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <div className="flex items-center gap-2.5 text-[13px] font-medium">
                  <CheckCircle2 size={18} style={{ color: 'var(--status-completed)' }} />
                  <span>Semua sub-task selesai! Tandai repo ini sebagai Selesai?</span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleStatus(entry.id)}
                  className="h-8 px-3.5 rounded-full text-[12px] font-semibold"
                  style={{
                    background: 'var(--accent-solid)',
                    color: 'var(--accent-solid-text)',
                  }}
                >
                  Ya, Tandai Selesai
                </button>
              </div>
            )}

            {/* Inline Notes / "Terakhir sampai mana" */}
            <div>
              <label
                htmlFor="repo-notes-textarea"
                className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Catatan / Terakhir Sampai Mana
              </label>
              <textarea
                id="repo-notes-textarea"
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => {
                  if (notesDraft.trim() !== entry.description) {
                    onUpdateDescription(entry.id, notesDraft);
                  }
                }}
                placeholder="Contoh: Terakhir sampai integrasi auth, tinggal perbaiki refresh token..."
                className="w-full rounded-2xl px-3.5 py-2.5 text-[13px] outline-none resize-none"
                style={{
                  background: 'var(--surface-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            {/* Checklist Sub-Tasks Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-[11.5px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {isProject ? 'Checklist Sub-Task Repo' : 'Checklist Rencana Fitur'}
                </span>
                <span className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {progress.completed} / {progress.total} selesai ({progress.percent}%)
                </span>
              </div>

              {/* Progress Bar */}
              <div
                className="w-full h-2 rounded-full overflow-hidden mb-3.5"
                style={{ background: 'var(--surface-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progress.percent}%`,
                    background: 'var(--accent-solid)',
                  }}
                />
              </div>

              {/* Quick Add Form */}
              <form onSubmit={handleAddTask} className="flex gap-2 mb-3.5">
                <input
                  type="text"
                  autoFocus
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Tambah sub-task baru lalu tekan Enter..."
                  aria-label="Tambah sub-task baru"
                  className="flex-1 h-10 px-4 rounded-full text-[13px] outline-none"
                  style={{
                    background: 'var(--surface-subtle)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!newTask.trim()}
                  className="h-10 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  style={{
                    background: 'var(--accent-solid)',
                    color: 'var(--accent-solid-text)',
                  }}
                >
                  <Plus size={15} />
                  <span>Tambah</span>
                </button>
              </form>

              {/* Checklist Rows */}
              {entry.checklist.length === 0 ? (
                <div
                  className="rounded-2xl py-6 px-4 text-center text-[12.5px]"
                  style={{
                    border: '1.5px dashed var(--border-dashed)',
                    color: 'var(--text-muted)',
                  }}
                >
                  Belum ada item checklist. Tambahkan sub-task di atas agar Anda selalu ingat bagian
                  mana yang belum selesai.
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {entry.checklist.map((item) => {
                    const isEditing = editingItemId === item.id;
                    return (
                      <li
                        key={item.id}
                        className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 group"
                        style={{
                          background: 'var(--surface-subtle)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveInlineEdit(item.id);
                            }}
                            className="flex-1 flex items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onBlur={() => handleSaveInlineEdit(item.id)}
                              className="flex-1 bg-transparent text-[13px] outline-none border-b pb-0.5"
                              style={{ borderColor: 'var(--text-primary)' }}
                            />
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleChecklistItem(entry.id, item.id)}
                            className="flex-1 flex items-center gap-3 text-left min-w-0"
                          >
                            <span
                              className="w-5 h-5 rounded-[7px] inline-flex items-center justify-center shrink-0 transition-colors"
                              style={
                                item.completed
                                  ? {
                                      background: 'var(--accent-solid)',
                                      color: 'var(--accent-solid-text)',
                                    }
                                  : {
                                      border: '1.5px solid var(--border-strong)',
                                      background: 'var(--surface-card)',
                                    }
                              }
                            >
                              {item.completed && <Check size={13} strokeWidth={3} />}
                            </span>
                            <span
                              className="text-[13.5px] break-words"
                              style={{
                                color: item.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                                textDecoration: item.completed ? 'line-through' : 'none',
                              }}
                            >
                              {item.title}
                            </span>
                          </button>
                        )}

                        <div className="flex items-center gap-1 shrink-0 opacity-75 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItemId(item.id);
                              setEditingText(item.title);
                            }}
                            aria-label={`Edit sub-task ${item.title}`}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:opacity-75"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteChecklistItem(entry.id, item.id)}
                            aria-label={`Hapus sub-task ${item.title}`}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:opacity-75"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};
