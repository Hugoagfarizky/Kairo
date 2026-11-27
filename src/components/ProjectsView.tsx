import React from 'react';
import { LayoutGrid, List, Plus } from 'lucide-react';
import type {
  DashboardStats,
  ProjectFilter,
  RepoEntry,
  SortOption,
  ViewMode,
} from '../types/repo';
import { ProjectCard } from './ProjectCard';

interface ProjectsViewProps {
  projects: RepoEntry[];
  stats: DashboardStats;
  projectFilter: ProjectFilter;
  sortBy: SortOption;
  viewMode: ViewMode;
  onChangeProjectFilter: (filter: ProjectFilter) => void;
  onChangeSort: (sort: SortOption) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenRepo: (id: string) => void;
  onCreateRepo: () => void;
  onToggleProjectStatus: (id: string) => void;
  onOpenUrl: (url: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  stats,
  projectFilter,
  sortBy,
  viewMode,
  onChangeProjectFilter,
  onChangeSort,
  onChangeViewMode,
  onOpenRepo,
  onCreateRepo,
  onToggleProjectStatus,
  onOpenUrl,
}) => {
  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Toolbar */}
      <div className="bento-card rounded-[24px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'unfinished', label: 'Belum Selesai', count: stats.unfinishedProjects },
              { id: 'completed', label: 'Selesai', count: stats.completedProjects },
              { id: 'all', label: 'Semua Repo', count: stats.totalProjects },
            ] as Array<{ id: ProjectFilter; label: string; count: number }>
          ).map((tab) => {
            const active = projectFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeProjectFilter(tab.id)}
                className="h-9 px-4 rounded-full text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
                style={
                  active
                    ? {
                        background: 'var(--accent-solid)',
                        color: 'var(--accent-solid-text)',
                      }
                    : {
                        background: 'var(--surface-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <span>{tab.label}</span>
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  style={
                    active
                      ? { background: 'rgba(255,255,255,0.18)', color: 'var(--accent-solid-text)' }
                      : { background: 'var(--surface-card)', color: 'var(--text-primary)' }
                  }
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={sortBy}
            onChange={(e) => onChangeSort(e.target.value as SortOption)}
            aria-label="Urutkan project repo"
            className="h-9 px-3.5 rounded-full text-[12.5px] font-medium outline-none cursor-pointer"
            style={{
              background: 'var(--surface-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="updated">Terakhir diubah</option>
            <option value="newest">Terbaru dibuat</option>
            <option value="name">Nama A–Z</option>
            <option value="progress">Progres checklist</option>
          </select>

          <div
            className="inline-flex items-center p-1 rounded-full"
            style={{ background: 'var(--surface-subtle)' }}
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-label="Tampilan Grid"
              className="w-8 h-7 rounded-full inline-flex items-center justify-center"
              style={
                viewMode === 'grid'
                  ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              aria-label="Tampilan List"
              className="w-8 h-7 rounded-full inline-flex items-center justify-center"
              style={
                viewMode === 'list'
                  ? { background: 'var(--accent-solid)', color: 'var(--accent-solid-text)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <List size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Repo List / Grid */}
      {projects.length === 0 ? (
        <div className="bento-card rounded-[28px] p-12 text-center">
          <h2 className="text-[16px] font-semibold">
            {projectFilter === 'unfinished'
              ? 'Mantap! Tidak ada repo yang belum selesai.'
              : projectFilter === 'completed'
                ? 'Belum ada repo yang selesai.'
                : 'Belum ada project repo.'}
          </h2>
          <p className="text-[13px] mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            Catat repo GitHub Anda beserta checklist sub-task supaya mudah dilanjutkan kapan saja.
          </p>
          <button
            type="button"
            onClick={onCreateRepo}
            className="mt-5 h-10 px-5 rounded-full text-[13px] font-semibold inline-flex items-center gap-2"
            style={{
              background: 'var(--accent-solid)',
              color: 'var(--accent-solid-text)',
            }}
          >
            <Plus size={16} />
            <span>Tambah Project Repo</span>
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {projects.map((repo) => (
            <ProjectCard
              key={repo.id}
              repo={repo}
              viewMode={viewMode}
              onOpen={onOpenRepo}
              onToggleStatus={onToggleProjectStatus}
              onOpenUrl={onOpenUrl}
            />
          ))}
        </div>
      )}
    </div>
  );
};
