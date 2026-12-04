import React from 'react';
import {
  Download,
  FolderGit2,
  LayoutGrid,
  Lightbulb,
  Settings,
  Upload,
} from 'lucide-react';
import type { DashboardStats, NavSection, ProjectFilter } from '../types/repo';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeSection: NavSection;
  projectFilter: ProjectFilter;
  stats: DashboardStats;
  onSelectSection: (section: NavSection) => void;
  onQuickFilter: (filter: ProjectFilter) => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  projectFilter,
  stats,
  onSelectSection,
  onQuickFilter,
  onExportBackup,
  onImportBackup,
  onOpenSettings,
}) => {
  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutGrid size={17} />,
    },
    {
      id: 'projects',
      label: 'Project Repo',
      icon: <FolderGit2 size={17} />,
      badge: stats.totalProjects,
    },
    {
      id: 'plans',
      label: 'Rencana Repo',
      icon: <Lightbulb size={17} />,
      badge: stats.totalPlans,
    },
  ];

  return (
    <aside
      className="bento-sidebar w-[236px] shrink-0 rounded-[28px] p-5 flex flex-col justify-between h-full"
      aria-label="Navigasi utama"
    >
      <div className="flex flex-col gap-6 overflow-y-auto bento-scroll pr-0.5">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-1.5 pt-1">
          <BrandLogo size={36} />
          <div className="min-w-0">
            <div className="text-[18px] font-bold tracking-tight leading-none truncate">
              Kairo
            </div>
            <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
              Repo Workspace
            </div>
          </div>
        </div>

        {/* Main Navigation Pills */}
        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className="flex items-center justify-between px-4 py-2.5 rounded-full text-[13.5px] font-medium transition-all"
                style={
                  isActive
                    ? {
                        background: 'var(--accent-solid)',
                        color: 'var(--accent-solid-text)',
                      }
                    : {
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                    style={
                      isActive
                        ? {
                            background: 'rgba(255,255,255,0.18)',
                            color: 'var(--accent-solid-text)',
                          }
                        : {
                            background: 'var(--surface-subtle)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status Quick Jump (Inspired by TEAMS section in reference) */}
        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="text-[10.5px] font-semibold uppercase tracking-wider px-3 mb-2.5"
            style={{ color: 'var(--text-muted)' }}
          >
            Status Repo
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onQuickFilter('unfinished')}
              className="flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] transition-colors hover:opacity-90"
              style={{
                background:
                  activeSection === 'projects' && projectFilter === 'unfinished'
                    ? 'var(--surface-subtle)'
                    : 'transparent',
                color: 'var(--text-primary)',
              }}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: 'var(--status-unfinished)' }}
                />
                <span>Belum Selesai</span>
              </span>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {stats.unfinishedProjects}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickFilter('completed')}
              className="flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] transition-colors hover:opacity-90"
              style={{
                background:
                  activeSection === 'projects' && projectFilter === 'completed'
                    ? 'var(--surface-subtle)'
                    : 'transparent',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: 'var(--status-completed)' }}
                />
                <span>Selesai</span>
              </span>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {stats.completedProjects}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('plans')}
              className="flex items-center justify-between px-3 py-2 rounded-2xl text-[13px] transition-colors hover:opacity-90"
              style={{
                background: activeSection === 'plans' ? 'var(--surface-subtle)' : 'transparent',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border-2"
                  style={{ borderColor: 'var(--text-secondary)' }}
                />
                <span>Rencana Repo</span>
              </span>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {stats.totalPlans}
              </span>
            </button>
          </div>
        </div>

        {/* Backup Actions (Inspired by INTEGRATIONS section in reference) */}
        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="text-[10.5px] font-semibold uppercase tracking-wider px-3 mb-2.5"
            style={{ color: 'var(--text-muted)' }}
          >
            Backup Lokal
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex items-center gap-2.5 px-3 py-2 rounded-2xl text-[13px] transition-colors hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Download size={15} />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={onImportBackup}
              className="flex items-center gap-2.5 px-3 py-2 rounded-2xl text-[13px] transition-colors hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Upload size={15} />
              <span>Import JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Settings Button */}
      <div className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-[13.5px] font-medium transition-colors hover:opacity-85"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Settings size={16} />
          <span>Pengaturan</span>
        </button>
      </div>
    </aside>
  );
};
