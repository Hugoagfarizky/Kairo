import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { PlansView } from './components/PlansView';
import { ProjectsView } from './components/ProjectsView';
import { RepoDetailModal } from './components/RepoDetailModal';
import { RepoFormModal } from './components/RepoFormModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  addChecklistItem,
  addRepoEntry,
  computeDashboardStats,
  createDefaultAppData,
  deleteChecklistItem,
  deleteRepoEntry,
  filterAndSortEntries,
  getFocusProject,
  promotePlanToProject,
  toggleChecklistItem,
  togglePinEntry,
  toggleProjectStatus,
  updateChecklistItemTitle,
  updateRepoEntry,
} from './lib/repoStore';
import {
  exportBackupData,
  importBackupData,
  loadAppData,
  openExternalUrl,
  saveAppData,
  subscribeExternalDataChanges,
} from './lib/storageClient';
import type {
  AppData,
  CreateRepoInput,
  ItemKind,
  NavSection,
  ProjectFilter,
  RepoEntry,
  SortOption,
  ThemeMode,
  UpdateRepoInput,
  ViewMode,
} from './types/repo';

function applyThemeToDocument(theme: ThemeMode): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', theme);
  }
  try {
    window.localStorage.setItem('kairo.theme', theme);
  } catch {
    // ignore storage errors
  }
}

export const App: React.FC = () => {
  const [appData, setAppData] = useState<AppData>(createDefaultAppData);
  const [hydrated, setHydrated] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('unfinished');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formModal, setFormModal] = useState<{
    open: boolean;
    defaultKind: ItemKind;
    editing: RepoEntry | null;
  }>({ open: false, defaultKind: 'project', editing: null });
  const [deleteTarget, setDeleteTarget] = useState<RepoEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const skipNextSaveRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Load persisted data on mount & subscribe to external updates (e.g., MCP Server)
  useEffect(() => {
    let active = true;
    void loadAppData().then((loaded) => {
      if (!active) return;
      skipNextSaveRef.current = true;
      setAppData(loaded);
      applyThemeToDocument(loaded.settings.theme);
      setHydrated(true);
    });

    const unsubscribe = subscribeExternalDataChanges((freshData) => {
      if (!active) return;
      skipNextSaveRef.current = true;
      setAppData(freshData);
      applyThemeToDocument(freshData.settings.theme);
      showToast('Data disinkronkan dari MCP');
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [showToast]);

  // Sync theme changes to <meta name="color-scheme">
  useEffect(() => {
    if (!hydrated) return;
    applyThemeToDocument(appData.settings.theme);
  }, [appData.settings.theme, hydrated]);

  // Debounced auto-save to %APPDATA%\RepoChecklist\data.json
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const handle = window.setTimeout(() => {
      void saveAppData(appData);
    }, 180);
    return () => window.clearTimeout(handle);
  }, [appData, hydrated]);

  // Keyboard shortcuts: Ctrl+K (search), Ctrl+N (new repo/plan)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setFormModal({
          open: true,
          defaultKind: activeSection === 'plans' ? 'plan' : 'project',
          editing: null,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection]);

  const stats = useMemo(() => computeDashboardStats(appData.items), [appData.items]);
  const focusProject = useMemo(() => getFocusProject(appData.items), [appData.items]);

  const filteredProjects = useMemo(
    () =>
      filterAndSortEntries(appData.items, {
        kind: 'project',
        statusFilter: projectFilter,
        query: searchQuery,
        sort: sortBy,
      }),
    [appData.items, projectFilter, searchQuery, sortBy]
  );

  const filteredPlans = useMemo(
    () =>
      filterAndSortEntries(appData.items, {
        kind: 'plan',
        query: searchQuery,
        sort: sortBy,
      }),
    [appData.items, searchQuery, sortBy]
  );

  const selectedEntry = useMemo(
    () => appData.items.find((i) => i.id === selectedId) ?? null,
    [appData.items, selectedId]
  );

  const handleCreate = useCallback(
    (input: CreateRepoInput) => {
      setAppData((prev) => {
        const res = addRepoEntry(prev, input);
        return res.data;
      });
      showToast(
        input.kind === 'plan'
          ? `Rencana "${input.name.trim()}" ditambahkan`
          : `Project "${input.name.trim()}" ditambahkan`
      );
    },
    [showToast]
  );

  const handleUpdate = useCallback(
    (id: string, patch: UpdateRepoInput) => {
      setAppData((prev) => updateRepoEntry(prev, id, patch));
      showToast('Perubahan disimpan');
    },
    [showToast]
  );

  const handleToggleStatus = useCallback(
    (id: string) => {
      const target = appData.items.find((i) => i.id === id);
      setAppData((prev) => toggleProjectStatus(prev, id));
      if (target) {
        showToast(
          target.status === 'completed'
            ? `"${target.name}" dipindah ke Belum Selesai`
            : `"${target.name}" ditandai Selesai!`
        );
      }
    },
    [appData.items, showToast]
  );

  const handlePromotePlan = useCallback(
    (id: string) => {
      const target = appData.items.find((i) => i.id === id);
      setAppData((prev) => promotePlanToProject(prev, id));
      setProjectFilter('unfinished');
      if (target) {
        showToast(`"${target.name}" dipindah ke Project Repo (Belum Selesai)`);
      }
    },
    [appData.items, showToast]
  );

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    const removedName = deleteTarget.name;
    const removedId = deleteTarget.id;
    setAppData((prev) => deleteRepoEntry(prev, removedId));
    if (selectedId === removedId) {
      setSelectedId(null);
    }
    setDeleteTarget(null);
    showToast(`"${removedName}" dihapus`);
  }, [deleteTarget, selectedId, showToast]);

  const handleToggleTheme = useCallback(() => {
    setAppData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const handleExportBackup = useCallback(async () => {
    const res = await exportBackupData(appData);
    if (!res.canceled) {
      showToast('Backup JSON berhasil disimpan');
    }
  }, [appData, showToast]);

  const handleImportBackup = useCallback(async () => {
    const res = await importBackupData();
    if (res.canceled) return;
    if (res.error || !res.data) {
      showToast(res.error ?? 'Gagal mengimpor backup');
      return;
    }
    setAppData(res.data);
    showToast(`Berhasil memuat ${res.data.items.length} item dari backup`);
  }, [showToast]);

  const handleLoadSampleData = useCallback(() => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 86400000);

    let next = appData;
    const r1 = addRepoEntry(
      next,
      {
        kind: 'project',
        name: 'ecommerce-nextjs-api',
        repoUrl: 'https://github.com/username/ecommerce-nextjs-api',
        description: 'Terakhir sampai integrasi webhook pembayaran & halaman invoice PDF.',
        status: 'unfinished',
        initialChecklist: [
          'Setup Prisma schema & migrasi',
          'Auth JWT + Refresh token',
          'Integrasi webhook Midtrans',
          'Export invoice ke PDF',
        ],
      },
      now
    );
    next = toggleChecklistItem(r1.data, r1.created.id, r1.created.checklist[0].id, twoDaysAgo);
    next = toggleChecklistItem(next, r1.created.id, r1.created.checklist[1].id, yesterday);
    next = togglePinEntry(next, r1.created.id, now);

    const r2 = addRepoEntry(
      next,
      {
        kind: 'project',
        name: 'ai-markdown-summarizer',
        repoUrl: 'https://github.com/username/ai-markdown-summarizer',
        description: 'Tinggal tambah dukungan batch folder dan CLI progress spinner.',
        status: 'unfinished',
        initialChecklist: ['CLI parser argumen', 'Batch folder processing', 'Unit test CLI'],
      },
      yesterday
    );
    next = toggleChecklistItem(r2.data, r2.created.id, r2.created.checklist[0].id, yesterday);

    const r3 = addRepoEntry(
      next,
      {
        kind: 'project',
        name: 'portfolio-minimal-v2',
        repoUrl: 'https://github.com/username/portfolio-minimal-v2',
        description: 'Sudah live di production dengan skor Lighthouse 99.',
        status: 'completed',
        initialChecklist: ['Desain bento grid', 'Dark mode toggle', 'Deploy produksi'],
      },
      twoDaysAgo
    );
    next = r3.data;
    for (const item of r3.created.checklist) {
      next = toggleChecklistItem(next, r3.created.id, item.id, twoDaysAgo);
    }

    next = addRepoEntry(
      next,
      {
        kind: 'plan',
        name: 'finance-tracker-pwa',
        description: 'Aplikasi pencatat pengeluaran harian offline-first dengan grafik bulanan.',
        initialChecklist: ['Desain database IndexedDB', 'Kategori & budget bulanan', 'Export CSV'],
      },
      now
    ).data;

    next = addRepoEntry(
      next,
      {
        kind: 'plan',
        name: 'snippet-vault-cli',
        description: 'Penyimpan code snippet cepat di terminal dengan fuzzy search.',
        initialChecklist: ['Storage SQLite lokal', 'Fuzzy search interaktif'],
      },
      yesterday
    ).data;

    setAppData(next);
    showToast('Contoh data berhasil dimuat');
  }, [appData, showToast]);

  return (
    <div className="h-screen w-screen p-3.5 sm:p-4 flex gap-4 overflow-hidden">
      {/* Left Floating Rounded Sidebar */}
      <Sidebar
        activeSection={activeSection}
        projectFilter={projectFilter}
        stats={stats}
        onSelectSection={setActiveSection}
        onQuickFilter={(filter) => {
          setProjectFilter(filter);
          setActiveSection('projects');
        }}
        onExportBackup={() => void handleExportBackup()}
        onImportBackup={() => void handleImportBackup()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <TopBar
          activeSection={activeSection}
          displayName={appData.settings.displayName}
          unfinishedCount={stats.unfinishedProjects}
          searchQuery={searchQuery}
          searchInputRef={searchInputRef}
          theme={appData.settings.theme}
          onSearchChange={setSearchQuery}
          onCreatePrimary={() =>
            setFormModal({
              open: true,
              defaultKind: activeSection === 'plans' ? 'plan' : 'project',
              editing: null,
            })
          }
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <div className="flex-1 overflow-y-auto bento-scroll pr-1.5">
          {activeSection === 'dashboard' && (
            <DashboardView
              stats={stats}
              focusProject={focusProject}
              projects={filteredProjects}
              plans={filteredPlans}
              projectFilter={projectFilter}
              sortBy={sortBy}
              viewMode={viewMode}
              hasAnyItems={appData.items.length > 0}
              onChangeProjectFilter={setProjectFilter}
              onChangeSort={setSortBy}
              onChangeViewMode={setViewMode}
              onOpenRepo={setSelectedId}
              onCreateRepo={() =>
                setFormModal({ open: true, defaultKind: 'project', editing: null })
              }
              onCreatePlan={() => setFormModal({ open: true, defaultKind: 'plan', editing: null })}
              onEditEntry={(entry) =>
                setFormModal({ open: true, defaultKind: entry.kind, editing: entry })
              }
              onDeleteEntry={setDeleteTarget}
              onToggleProjectStatus={handleToggleStatus}
              onToggleChecklistItem={(repoId, itemId) =>
                setAppData((prev) => toggleChecklistItem(prev, repoId, itemId))
              }
              onQuickAddChecklistItem={(repoId, title) =>
                setAppData((prev) => addChecklistItem(prev, repoId, title))
              }
              onPromotePlan={handlePromotePlan}
              onOpenUrl={(url) => void openExternalUrl(url)}
              onGoToProjects={(filter) => {
                setProjectFilter(filter);
                setActiveSection('projects');
              }}
              onGoToPlans={() => setActiveSection('plans')}
              onExportBackup={() => void handleExportBackup()}
              onImportBackup={() => void handleImportBackup()}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'projects' && (
            <ProjectsView
              projects={filteredProjects}
              stats={stats}
              projectFilter={projectFilter}
              sortBy={sortBy}
              viewMode={viewMode}
              onChangeProjectFilter={setProjectFilter}
              onChangeSort={setSortBy}
              onChangeViewMode={setViewMode}
              onOpenRepo={setSelectedId}
              onCreateRepo={() =>
                setFormModal({ open: true, defaultKind: 'project', editing: null })
              }
              onToggleProjectStatus={handleToggleStatus}
              onOpenUrl={(url) => void openExternalUrl(url)}
            />
          )}

          {activeSection === 'plans' && (
            <PlansView
              plans={filteredPlans}
              sortBy={sortBy}
              onChangeSort={setSortBy}
              onOpenPlan={setSelectedId}
              onCreatePlan={() => setFormModal({ open: true, defaultKind: 'plan', editing: null })}
              onPromotePlan={handlePromotePlan}
              onEditPlan={(plan) =>
                setFormModal({ open: true, defaultKind: 'plan', editing: plan })
              }
              onDeletePlan={setDeleteTarget}
            />
          )}
        </div>
      </main>

      {/* Modals (Native <dialog>) */}
      <RepoDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedId(null)}
        onEdit={(entry) => setFormModal({ open: true, defaultKind: entry.kind, editing: entry })}
        onDelete={setDeleteTarget}
        onToggleStatus={handleToggleStatus}
        onTogglePin={(id) => {
          setAppData((prev) => togglePinEntry(prev, id));
          showToast('Status pin diperbarui');
        }}
        onPromotePlan={handlePromotePlan}
        onUpdateDescription={(id, description) =>
          setAppData((prev) => updateRepoEntry(prev, id, { description }))
        }
        onAddChecklistItem={(repoId, title) =>
          setAppData((prev) => addChecklistItem(prev, repoId, title))
        }
        onToggleChecklistItem={(repoId, itemId) =>
          setAppData((prev) => toggleChecklistItem(prev, repoId, itemId))
        }
        onUpdateChecklistItemTitle={(repoId, itemId, title) =>
          setAppData((prev) => updateChecklistItemTitle(prev, repoId, itemId, title))
        }
        onDeleteChecklistItem={(repoId, itemId) =>
          setAppData((prev) => deleteChecklistItem(prev, repoId, itemId))
        }
        onOpenUrl={(url) => void openExternalUrl(url)}
      />

      <RepoFormModal
        isOpen={formModal.open}
        defaultKind={formModal.defaultKind}
        editingEntry={formModal.editing}
        onClose={() => setFormModal((prev) => ({ ...prev, open: false, editing: null }))}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'plan' ? 'Hapus Rencana Repo?' : 'Hapus Project Repo?'}
        message={`"${deleteTarget?.name ?? ''}" beserta seluruh checklist di dalamnya akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <SettingsModal
        isOpen={settingsOpen}
        displayName={appData.settings.displayName}
        theme={appData.settings.theme}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={(patch) => {
          setAppData((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              ...patch,
            },
          }));
          showToast('Pengaturan diperbarui');
        }}
        onExportBackup={() => void handleExportBackup()}
        onImportBackup={() => void handleImportBackup()}
      />

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-xl"
          style={{
            background: 'var(--accent-solid)',
            color: 'var(--accent-solid-text)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
