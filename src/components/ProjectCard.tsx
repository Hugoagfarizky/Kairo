import React from 'react';
import { Check, ExternalLink, Pin, RotateCcw } from 'lucide-react';
import { getChecklistProgress } from '../lib/repoStore';
import type { RepoEntry, ViewMode } from '../types/repo';
import { RingProgress } from './CircularProgress';

interface ProjectCardProps {
  repo: RepoEntry;
  viewMode: ViewMode;
  onOpen: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onOpenUrl: (url: string) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  repo,
  viewMode,
  onOpen,
  onToggleStatus,
  onOpenUrl,
}) => {
  const progress = getChecklistProgress(repo);
  const isDone = repo.status === 'completed';
  const ringLabel =
    progress.total > 0 ? `${progress.completed}/${progress.total}` : isDone ? '✓' : '0/0';
  const remainingCount = progress.total - progress.completed;
  const statusColor = isDone ? 'var(--status-completed)' : 'var(--status-unfinished)';
  // Marking done is the main action (amber); reopening a finished repo stays quiet.
  const toggleStyle: React.CSSProperties = isDone
    ? { background: 'var(--surface-subtle)', color: 'var(--text-primary)' }
    : { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' };

  if (viewMode === 'list') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(repo.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(repo.id);
          }
        }}
        className="bento-card rounded-[20px] px-5 py-3.5 flex items-center justify-between gap-4 transition-all hover:-translate-y-0.5 hover:border-[var(--border-strong)] cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <RingProgress percent={progress.percent} label={ringLabel} size={40} strokeWidth={3} variant="on-light" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[14.5px] truncate">{repo.name}</span>
              {repo.pinned && (
                <Pin size={12} className="shrink-0 opacity-80" aria-label="Dipin di Dashboard" />
              )}
              <span
                className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full shrink-0"
                style={{
                  background: `color-mix(in srgb, ${statusColor} 12%, transparent)`,
                  color: statusColor,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: statusColor }}
                />
                {isDone ? 'Selesai' : 'Belum Selesai'}
              </span>
            </div>
            <p className="text-[12px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {repo.description ||
                (progress.total > 0
                  ? remainingCount > 0
                    ? `${remainingCount} sub-task lagi untuk diselesaikan`
                    : 'Semua sub-task checklist sudah selesai'
                  : 'Klik untuk menambahkan catatan atau checklist sub-task')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {repo.repoUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenUrl(repo.repoUrl!);
              }}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors"
              style={{ background: 'var(--surface-subtle)', color: 'var(--text-secondary)' }}
              title={`Buka ${repo.repoUrl}`}
              aria-label={`Buka link GitHub ${repo.name}`}
            >
              <ExternalLink size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleStatus(repo.id);
            }}
            className="h-8 px-3.5 rounded-full text-[11.5px] font-medium inline-flex items-center gap-1.5 transition-colors"
            style={toggleStyle}
          >
            {isDone ? <RotateCcw size={12} /> : <Check size={13} />}
            <span>{isDone ? 'Lanjutkan Lagi' : 'Tandai Selesai'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(repo.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(repo.id);
        }
      }}
      className="bento-card rounded-[24px] p-5 flex flex-col justify-between min-h-[168px] transition-all hover:-translate-y-0.5 hover:border-[var(--border-strong)] cursor-pointer group"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="text-[15.5px] font-semibold tracking-tight truncate">{repo.name}</h3>
              {repo.pinned && (
                <Pin size={12} className="shrink-0 opacity-75" aria-label="Dipin di Dashboard" />
              )}
            </div>
            <div
              className="inline-flex items-center gap-1.5 text-[12px] mt-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: statusColor }}
              />
              <span>{isDone ? 'Selesai' : 'Belum Selesai'}</span>
              {progress.total > 0 && (
                <span className="opacity-70">
                  · {progress.completed}/{progress.total} checklist
                </span>
              )}
            </div>
          </div>

          <RingProgress percent={progress.percent} label={ringLabel} size={44} strokeWidth={3.2} variant="on-light" />
        </div>

        <p
          className="text-[12px] leading-relaxed mt-3 line-clamp-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          {repo.description ? (
            <>
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Catatan: </span>
              {repo.description}
            </>
          ) : progress.total > 0 ? (
            remainingCount > 0 ? (
              `Sisa ${remainingCount} sub-task: ${
                repo.checklist.find((c) => !c.completed)?.title ?? ''
              }`
            ) : (
              'Semua sub-task pada checklist sudah selesai dikerjakan.'
            )
          ) : (
            'Belum ada catatan. Klik kartu untuk menambahkan checklist sub-task.'
          )}
        </p>
      </div>

      <div
        className="flex items-center justify-between gap-2 pt-3 mt-3 border-t"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {repo.repoUrl ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenUrl(repo.repoUrl!);
            }}
            className="inline-flex items-center gap-1 text-[11.5px] truncate max-w-[145px] transition-colors hover:text-[var(--text-primary)]"
            style={{ color: 'var(--text-secondary)' }}
            title={repo.repoUrl}
          >
            <ExternalLink size={12} className="shrink-0" />
            <span className="truncate">Buka GitHub</span>
          </button>
        ) : (
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {new Date(repo.updatedAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            })}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(repo.id);
          }}
          className="h-7 px-3 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0"
          style={toggleStyle}
        >
          {isDone ? <RotateCcw size={11} /> : <Check size={12} />}
          <span>{isDone ? 'Belum Selesai' : 'Selesai'}</span>
        </button>
      </div>
    </div>
  );
};
