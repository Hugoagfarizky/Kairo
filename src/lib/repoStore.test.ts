import { describe, expect, it } from 'vitest';
import {
  addChecklistItem,
  addRepoEntry,
  computeDashboardStats,
  createDefaultAppData,
  deleteChecklistItem,
  deleteRepoEntry,
  filterAndSortEntries,
  getChecklistProgress,
  getFocusProject,
  promotePlanToProject,
  toggleChecklistItem,
  togglePinEntry,
  toggleProjectStatus,
  validateAndSanitizeBackup,
} from './repoStore';

describe('repoStore domain logic', () => {
  it('adds projects and separates unfinished vs completed', () => {
    let state = createDefaultAppData();
    const t1 = new Date('2026-11-20T10:00:00.000Z');
    const t2 = new Date('2026-11-21T10:00:00.000Z');

    const res1 = addRepoEntry(
      state,
      {
        kind: 'project',
        name: 'ecommerce-api',
        repoUrl: 'github.com/user/ecommerce-api',
        description: 'Belum selesai bagian payment webhook',
        initialChecklist: ['Setup auth', 'Integrasi Midtrans'],
      },
      t1
    );
    state = res1.data;

    const res2 = addRepoEntry(
      state,
      {
        kind: 'project',
        name: 'portfolio-v2',
        status: 'completed',
        description: 'Sudah deploy ke Vercel',
      },
      t2
    );
    state = res2.data;

    expect(res1.created.repoUrl).toBe('https://github.com/user/ecommerce-api');
    expect(
      filterAndSortEntries(state.items, { kind: 'project', statusFilter: 'unfinished' })
    ).toHaveLength(1);
    expect(
      filterAndSortEntries(state.items, { kind: 'project', statusFilter: 'completed' })
    ).toHaveLength(1);
  });

  it('manages checklist sub-tasks and computes progress accurately', () => {
    let state = createDefaultAppData();
    const { data, created } = addRepoEntry(state, {
      kind: 'project',
      name: 'pos-desktop',
      initialChecklist: ['Login screen', 'Cetak struk'],
    });
    state = addChecklistItem(data, created.id, 'Laporan harian');

    const repo = state.items[0];
    expect(repo.checklist).toHaveLength(3);
    expect(getChecklistProgress(repo)).toEqual({ completed: 0, total: 3, percent: 0 });

    state = toggleChecklistItem(state, repo.id, repo.checklist[0].id);
    state = toggleChecklistItem(state, repo.id, repo.checklist[1].id);
    expect(getChecklistProgress(state.items[0])).toEqual({ completed: 2, total: 3, percent: 67 });

    state = deleteChecklistItem(state, repo.id, repo.checklist[2].id);
    expect(getChecklistProgress(state.items[0])).toEqual({ completed: 2, total: 2, percent: 100 });
  });

  it('promotes a planned repo into an unfinished active project keeping its checklist', () => {
    let state = createDefaultAppData();
    const res = addRepoEntry(state, {
      kind: 'plan',
      name: 'ai-notes-cli',
      description: 'CLI untuk meringkas catatan markdown',
      initialChecklist: ['Inisialisasi CLI', 'Parser markdown'],
    });
    state = res.data;

    expect(filterAndSortEntries(state.items, { kind: 'plan' })).toHaveLength(1);
    expect(filterAndSortEntries(state.items, { kind: 'project' })).toHaveLength(0);

    state = promotePlanToProject(state, res.created.id);
    expect(filterAndSortEntries(state.items, { kind: 'plan' })).toHaveLength(0);

    const projects = filterAndSortEntries(state.items, {
      kind: 'project',
      statusFilter: 'unfinished',
    });
    expect(projects).toHaveLength(1);
    expect(projects[0].checklist).toHaveLength(2);
    expect(projects[0].name).toBe('ai-notes-cli');
  });

  it('toggles project status, pins focus project, and deletes entries', () => {
    let state = createDefaultAppData();
    const p1 = addRepoEntry(state, { kind: 'project', name: 'repo-a' });
    state = p1.data;
    const p2 = addRepoEntry(state, { kind: 'project', name: 'repo-b' });
    state = p2.data;

    state = togglePinEntry(state, p1.created.id);
    expect(getFocusProject(state.items)?.id).toBe(p1.created.id);

    state = toggleProjectStatus(state, p1.created.id);
    expect(state.items.find((i) => i.id === p1.created.id)?.status).toBe('completed');

    state = deleteRepoEntry(state, p2.created.id);
    expect(state.items).toHaveLength(1);
  });

  it('computes dashboard stats and validates backup JSON', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    let state = createDefaultAppData();
    const p1 = addRepoEntry(
      state,
      { kind: 'project', name: 'tracker', initialChecklist: ['UI', 'IPC'] },
      now
    );
    state = toggleChecklistItem(p1.data, p1.created.id, p1.created.checklist[0].id, now);
    state = addRepoEntry(state, { kind: 'project', name: 'done-app', status: 'completed' }, now).data;
    state = addRepoEntry(
      state,
      { kind: 'plan', name: 'future-saas', initialChecklist: ['Riset'] },
      now
    ).data;

    const stats = computeDashboardStats(state.items, now);
    expect(stats.totalProjects).toBe(2);
    expect(stats.unfinishedProjects).toBe(1);
    expect(stats.completedProjects).toBe(1);
    expect(stats.totalPlans).toBe(1);
    expect(stats.completedTasks).toBe(1);
    expect(stats.totalTasks).toBe(2);
    expect(stats.weeklyActivity).toHaveLength(7);

    const sanitized = validateAndSanitizeBackup(JSON.parse(JSON.stringify(state)));
    expect(sanitized).not.toBeNull();
    expect(sanitized?.items).toHaveLength(3);
    expect(validateAndSanitizeBackup({ invalid: true })).toBeNull();
  });
});
