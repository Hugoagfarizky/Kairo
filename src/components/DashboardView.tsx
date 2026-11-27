import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Download,
  FolderGit2,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { getChecklistProgress } from '../lib/repoStore';
import type {
  DashboardStats,
  ProjectFilter,
  RepoEntry,
  SortOption,
  ViewMode,
} from '../types/repo';
import { ActivityChart } from './ActivityChart';
import { ConcentricProgressRing, RingProgress } from './CircularProgress';
import { PlanCard } from './PlanCard';
import { ProjectCard } from './ProjectCard';

interface DashboardViewProps {
  stats: DashboardStats;
  focusProject: RepoEntry | null;
  projects: RepoEntry[];
  plans: RepoEntry[];
  projectFilter: ProjectFilter;
  sortBy: SortOption;
  viewMode: ViewMode;
  hasAnyItems: boolean;
  onChangeProjectFilter: (filter: ProjectFilter) => void;
  onChangeSort: (sort: SortOption) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenRepo: (id: string) => void;
  onCreateRepo: () => void;
  onCreatePlan: () => void;
  onEditEntry: (entry: RepoEntry) => void;
  onDeleteEntry: (entry: RepoEntry) => void;
  onToggleProjectStatus: (id: string) => void;
  onToggleChecklistItem: (repoId: string, itemId: string) => void;
  onQuickAddChecklistItem: (repoId: string, title: string) => void;
  onPromotePlan: (id: string) => void;
  onOpenUrl: (url: string) => void;
  onGoToProjects: (filter: ProjectFilter) => void;
  onGoToPlans: () => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onLoadSampleData: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  focusProject,
  projects,
  plans,
  projectFilter,
  sortBy,
  viewMode,
  hasAnyItems,
  onChangeProjectFilter,
  onChangeSort,
  onChangeViewMode,
  onOpenRepo,
  onCreateRepo,
  onCreatePlan,
  onEditEntry,
  onDeleteEntry,
  onToggleProjectStatus,
  onToggleChecklistItem,
  onQuickAddChecklistItem,
  onPromotePlan,
  onOpenUrl,
  onGoToProjects,
  onGoToPlans,
  onExportBackup,
  onImportBackup,
  onLoadSampleData,
}) => {
  const [quickTask, setQuickTask] = useState('');

  const focusProgress = focusProject ? getChecklistProgress(focusProject) : null;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusProject || !quickTask.trim()) return;
    onQuickAddChecklistItem(focusProject.id, quickTask);
    setQuickTask('');
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Helpful first-run banner when workspace is completely empty */}
      {!hasAnyItems && (
        <div
          className="bento-card rounded-[24px] p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0"
              style={{
                background: 'var(--accent-solid)',
                color: 'var(--accent-solid-text)',
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold">Selamat datang di Kairo!</h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Mulai catat repo GitHub yang belum selesai agar tidak terlupa, atau coba lihat contoh
                data terlebih dahulu.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="h-9 px-4 rounded-full text-[12.5px] font-medium transition-colors"
              style={{
                background: 'var(--surface-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Isi Contoh Data
            </button>
            <button
              type="button"
              onClick={onCreateRepo}
              className="h-9 px-4 rounded-full text-[12.5px] font-semibold"
              style={{
                background: 'var(--accent-solid)',
                color: 'var(--accent-solid-text)',
              }}
            >
              + Tambah Repo Pertama
            </button>
          </div>
        </div>
      )}

      {/* ROW 1: 3 Signature Bento Cards (Overall Info Dark Card + Weekly Chart + Overall Progress Ring) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="Ringkasan statistik">
        {/* Card 1: Dark Charcoal Hero Overview ("Overall Information" from reference) */}
        <div className="bento-hero rounded-[28px] p-5 lg:col-span-5 flex flex-col justify-between min-h-[228px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight">Ringkasan Repo</h2>
            <button
              type="button"
              onClick={() => onGoToProjects('unfinished')}
              className="text-[11.5px] opacity-75 hover:opacity-100 inline-flex items-center gap-1"
              style={{ color: '#E5E7EB' }}
            >
              <span>Kelola</span>
              <ChevronRight size={13} />
            </button>
          </div>

          {/* Big Numbers Row */}
          <div className="grid grid-cols-2 gap-4 my-3.5 items-center">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[36px] font-bold tracking-tight leading-none">
                {stats.completedTasks}
              </span>
              <span
                className="text-[11.5px] leading-tight"
                style={{ color: 'var(--text-on-hero-muted)' }}
              >
                Sub-task
                <br />
                selesai
              </span>
            </div>

            <div
              className="flex items-baseline gap-2.5 pl-4 border-l"
              style={{ borderColor: 'rgba(255,255,255,0.14)' }}
            >
              <span className="text-[36px] font-bold tracking-tight leading-none">
                {stats.unfinishedProjects}
              </span>
              <span
                className="text-[11.5px] leading-tight"
                style={{ color: 'var(--text-on-hero-muted)' }}
              >
                Repo belum
                <br />
                selesai
              </span>
            </div>
          </div>

          {/* Subtle progress bar */}
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-4">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${stats.overallProgress}%` }}
            />
          </div>

          {/* 3 Clickable Contrast Mini-Tiles */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onGoToProjects('all')}
              className="rounded-2xl py-3 px-2 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-0.5"
              style={{
                background: 'var(--surface-hero-tile)',
                color: 'var(--surface-hero-tile-text)',
              }}
            >
              <Target size={15} className="mb-1 opacity-80" />
              <span className="text-[22px] font-bold leading-none">{stats.totalProjects}</span>
              <span
                className="text-[10.5px] font-medium mt-1"
                style={{ color: 'var(--surface-hero-tile-muted)' }}
              >
                Total Repo
              </span>
            </button>

            <button
              type="button"
              onClick={() => onGoToProjects('unfinished')}
              className="rounded-2xl py-3 px-2 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-0.5"
              style={{
                background: 'var(--surface-hero-tile)',
                color: 'var(--surface-hero-tile-text)',
              }}
            >
              <CircleDashed size={15} className="mb-1 opacity-80" />
              <span className="text-[22px] font-bold leading-none">
                {stats.unfinishedProjects}
              </span>
              <span
                className="text-[10.5px] font-medium mt-1"
                style={{ color: 'var(--surface-hero-tile-muted)' }}
              >
                Belum Selesai
              </span>
            </button>

            <button
              type="button"
              onClick={() => onGoToProjects('completed')}
              className="rounded-2xl py-3 px-2 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-0.5"
              style={{
                background: 'var(--surface-hero-tile)',
                color: 'var(--surface-hero-tile-text)',
              }}
            >
              <CheckCircle2 size={15} className="mb-1 opacity-80" />
              <span className="text-[22px] font-bold leading-none">{stats.completedProjects}</span>
              <span
                className="text-[10.5px] font-medium mt-1"
                style={{ color: 'var(--surface-hero-tile-muted)' }}
              >
                Selesai
              </span>
            </button>
          </div>
        </div>

        {/* Card 2: Frosted Weekly Progress Card */}
        <div className="bento-frosted rounded-[28px] p-5 lg:col-span-4 flex flex-col justify-between min-h-[228px]">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight">Aktivitas 7 Hari</h2>
              <TrendingUp size={16} style={{ color: 'var(--text-secondary)' }} />
            </div>
            <div
              className="flex items-center gap-4 mt-1.5 text-[11.5px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--text-primary)' }}
                />
                Sub-task
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--text-muted)' }}
                />
                Update Repo
              </span>
            </div>
          </div>

          <div className="mt-2">
            <ActivityChart data={stats.weeklyActivity} />
          </div>
        </div>

        {/* Card 3: Overall Progress Concentric Ring Card ("Month progress" from reference) */}
        <div className="bento-card rounded-[28px] p-5 lg:col-span-3 flex flex-col justify-between min-h-[228px]">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight">Progres Total</h2>
              <FolderGit2 size={16} style={{ color: 'var(--text-secondary)' }} />
            </div>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              {stats.totalTasks > 0
                ? `${stats.completedTasks} dari ${stats.totalTasks} sub-task selesai`
                : `${stats.completedProjects} dari ${stats.totalProjects} repo selesai`}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 my-2">
            <div className="flex flex-col gap-2 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--text-primary)' }}
                />
                Task ({stats.taskCompletionRate}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--text-secondary)' }}
                />
                Repo ({stats.projectCompletionRate}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--text-muted)' }}
                />
                Rencana ({stats.totalPlans})
              </span>
            </div>

            <ConcentricProgressRing
              outerPercent={stats.taskCompletionRate}
              middlePercent={stats.projectCompletionRate}
              innerPercent={stats.planReadinessRate}
              centerPercent={stats.overallProgress}
              size={112}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onImportBackup}
              title="Import Backup JSON"
              aria-label="Import Backup JSON"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-transform active:scale-95"
              style={{
                background: 'var(--accent-solid)',
                color: 'var(--accent-solid-text)',
              }}
            >
              <Upload size={14} />
            </button>
            <button
              type="button"
              onClick={onExportBackup}
              className="flex-1 h-9 px-3 rounded-full text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors hover:opacity-85"
              style={{
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
                background: 'transparent',
              }}
            >
              <span>Export Backup</span>
              <Download size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* ROW 2: Focus Checklist (Left, like "Month goals") + Planned Repos (Right, like "Task In process + Add task") */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Active Focus Checklist */}
        <div className="bento-card rounded-[28px] p-5 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <span
                  className="text-[10.5px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Fokus Checklist
                </span>
                <h2 className="text-[16px] font-bold tracking-tight truncate">
                  {focusProject ? focusProject.name : 'Belum ada repo aktif'}
                </h2>
              </div>

              {focusProject && focusProgress && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <RingProgress
                    percent={focusProgress.percent}
                    label={
                      focusProgress.total > 0
                        ? `${focusProgress.completed}/${focusProgress.total}`
                        : '0/0'
                    }
                    size={36}
                    strokeWidth={3}
                    variant="on-light"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenRepo(focusProject.id)}
                    aria-label="Buka detail fokus repo"
                    title="Buka detail & edit checklist"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:opacity-75"
                    style={{
                      background: 'var(--surface-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              )}
            </div>

            {focusProject ? (
              focusProject.checklist.length > 0 ? (
                <ul className="flex flex-col gap-2 max-h-[168px] overflow-y-auto bento-scroll pr-1">
                  {focusProject.checklist.slice(0, 6).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onToggleChecklistItem(focusProject.id, item.id)}
                        className="w-full flex items-center gap-2.5 text-left py-1 rounded-xl transition-opacity hover:opacity-85"
                      >
                        <span
                          className="w-4.5 h-4.5 rounded-[6px] inline-flex items-center justify-center shrink-0 transition-colors"
                          style={
                            item.completed
                              ? {
                                  background: 'var(--accent-solid)',
                                  color: 'var(--accent-solid-text)',
                                }
                              : {
                                  border: '1.5px solid var(--border-strong)',
                                  background: 'transparent',
                                }
                          }
                        >
                          {item.completed && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span
                          className="text-[13px] truncate"
                          style={{
                            color: item.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                            textDecoration: item.completed ? 'line-through' : 'none',
                          }}
                        >
                          {item.title}
                        </span>
                      </button>
                    </li>
                  ))}
                  {focusProject.checklist.length > 6 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => onOpenRepo(focusProject.id)}
                        className="text-[12px] font-medium pl-7"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        +{focusProject.checklist.length - 6} sub-task lainnya...
                      </button>
                    </li>
                  )}
                </ul>
              ) : (
                <p className="text-[12.5px] py-4" style={{ color: 'var(--text-muted)' }}>
                  Belum ada sub-task pada repo ini. Tambahkan di bawah agar mudah dilanjutkan nanti.
                </p>
              )
            ) : (
              <div className="py-6 text-center">
                <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                  Tambahkan project repo terlebih dahulu untuk menampilkan checklist fokus di sini.
                </p>
                <button
                  type="button"
                  onClick={onCreateRepo}
                  className="mt-3 h-8 px-4 rounded-full text-[12px] font-semibold"
                  style={{
                    background: 'var(--accent-solid)',
                    color: 'var(--accent-solid-text)',
                  }}
                >
                  + Tambah Repo
                </button>
              </div>
            )}
          </div>

          {focusProject && (
            <form onSubmit={handleQuickAdd} className="mt-3 pt-3 border-t flex gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <input
                type="text"
                value={quickTask}
                onChange={(e) => setQuickTask(e.target.value)}
                placeholder="Tambah sub-task cepat (Enter)..."
                aria-label="Tambah sub-task cepat"
                className="flex-1 h-8 px-3 rounded-full text-[12px] outline-none"
                style={{
                  background: 'var(--surface-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={!quickTask.trim()}
                className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 disabled:opacity-40"
                style={{
                  background: 'var(--accent-solid)',
                  color: 'var(--accent-solid-text)',
                }}
                aria-label="Simpan sub-task"
              >
                <Plus size={14} />
              </button>
            </form>
          )}
        </div>

        {/* Right: Rencana Repo ("Task In process (n)" + Dashed "+ Add task" card) */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-[16px] font-bold tracking-tight">
              Rencana Repo{' '}
              <span className="font-medium text-[14px]" style={{ color: 'var(--text-secondary)' }}>
                ({stats.totalPlans})
              </span>
            </h2>
            <button
              type="button"
              onClick={onGoToPlans}
              className="text-[12.5px] font-medium inline-flex items-center gap-1 hover:opacity-75"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Lihat semua rencana</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
            {plans.slice(0, 2).map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onOpen={onOpenRepo}
                onPromote={onPromotePlan}
                onEdit={onEditEntry}
                onDelete={onDeleteEntry}
              />
            ))}

            {/* Signature Dashed "+ Tambah Rencana" Card */}
            <button
              type="button"
              onClick={onCreatePlan}
              className={`rounded-[24px] p-5 min-h-[164px] flex flex-col items-center justify-center gap-2 transition-colors hover:opacity-90 ${
                plans.length === 0 ? 'sm:col-span-3' : plans.length === 1 ? 'sm:col-span-2' : ''
              }`}
              style={{
                border: '1.75px dashed var(--border-dashed)',
                background: 'var(--surface-frosted)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold">
                <Plus size={17} />
                <span>Tambah Rencana Repo</span>
              </span>
              <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                Catat ide repo yang ingin dibuat nanti
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ROW 3: Project Repo Section ("Last Projects" dark cards + filter/sort/view controls) */}
      <section aria-label="Daftar project repo">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5 px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[17px] font-bold tracking-tight">Project Repo</h2>

            {/* Clear Separation Pills: Belum Selesai | Selesai | Semua */}
            <div
              className="inline-flex items-center p-1 rounded-full"
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {(
                [
                  { id: 'unfinished', label: `Belum Selesai (${stats.unfinishedProjects})` },
                  { id: 'completed', label: `Selesai (${stats.completedProjects})` },
                  { id: 'all', label: `Semua (${stats.totalProjects})` },
                ] as Array<{ id: ProjectFilter; label: string }>
              ).map((tab) => {
                const active = projectFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeProjectFilter(tab.id)}
                    className="px-3 py-1 rounded-full text-[12px] font-medium transition-colors"
                    style={
                      active
                        ? {
                            background: 'var(--accent-solid)',
                            color: 'var(--accent-solid-text)',
                          }
                        : {
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              <span>Urutkan:</span>
              <select
                value={sortBy}
                onChange={(e) => onChangeSort(e.target.value as SortOption)}
                className="h-8 px-2.5 rounded-full text-[12px] font-medium outline-none cursor-pointer"
                style={{
                  background: 'var(--surface-card)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <option value="updated">Terakhir diubah</option>
                <option value="newest">Terbaru dibuat</option>
                <option value="name">Nama A–Z</option>
                <option value="progress">Progres tertinggi</option>
              </select>
            </label>

            <div
              className="inline-flex items-center p-0.5 rounded-full"
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => onChangeViewMode('grid')}
                aria-label="Tampilan Grid"
                title="Tampilan Grid"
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
                title="Tampilan List"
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

        {projects.length === 0 ? (
          <div className="bento-card rounded-[24px] p-8 text-center">
            <p className="text-[14px] font-medium">
              {projectFilter === 'unfinished'
                ? 'Tidak ada repo yang belum selesai.'
                : projectFilter === 'completed'
                  ? 'Belum ada repo yang ditandai selesai.'
                  : 'Belum ada project repo yang tercatat.'}
            </p>
            <p className="text-[12.5px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              Tambahkan repo GitHub Anda sekarang agar progres dan sub-tasknya selalu terpantau.
            </p>
            <button
              type="button"
              onClick={onCreateRepo}
              className="mt-4 h-9 px-5 rounded-full text-[12.5px] font-semibold"
              style={{
                background: 'var(--accent-solid)',
                color: 'var(--accent-solid-text)',
              }}
            >
              + Tambah Project Repo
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
      </section>
    </div>
  );
};
