import type {
  AppData,
  ChecklistItem,
  ChecklistProgress,
  CreateRepoInput,
  DailyActivityPoint,
  DashboardStats,
  ProjectFilter,
  ProjectStatus,
  RepoEntry,
  SortOption,
  UpdateRepoInput,
} from '../types/repo';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultAppData(): AppData {
  return {
    version: 1,
    items: [],
    settings: {
      theme: 'light',
      displayName: 'Developer',
    },
  };
}

export function normalizeUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?github\.com\//i.test(trimmed)) return `https://${trimmed}`;
  return `https://${trimmed}`;
}

export function createRepoEntry(input: CreateRepoInput, now = new Date()): RepoEntry {
  const iso = now.toISOString();
  const status: ProjectStatus = input.kind === 'plan' ? 'unfinished' : input.status ?? 'unfinished';
  const checklist: ChecklistItem[] = (input.initialChecklist ?? [])
    .map((line) => line.trim())
    .filter(Boolean)
    .map((title) => ({
      id: createId(),
      title,
      completed: false,
      createdAt: iso,
    }));

  return {
    id: createId(),
    kind: input.kind,
    name: input.name.trim(),
    repoUrl: normalizeUrl(input.repoUrl),
    description: (input.description ?? '').trim(),
    status,
    pinned: false,
    checklist,
    createdAt: iso,
    updatedAt: iso,
    completedAt: status === 'completed' ? iso : undefined,
  };
}

export function addRepoEntry(data: AppData, input: CreateRepoInput, now = new Date()): {
  data: AppData;
  created: RepoEntry;
} {
  const created = createRepoEntry(input, now);
  return {
    created,
    data: {
      ...data,
      items: [created, ...data.items],
    },
  };
}

export function updateRepoEntry(
  data: AppData,
  id: string,
  patch: UpdateRepoInput,
  now = new Date()
): AppData {
  const iso = now.toISOString();
  return {
    ...data,
    items: data.items.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = patch.status ?? item.status;
      const statusChanged = patch.status !== undefined && patch.status !== item.status;
      return {
        ...item,
        name: patch.name !== undefined ? patch.name.trim() : item.name,
        repoUrl: patch.repoUrl !== undefined ? normalizeUrl(patch.repoUrl) : item.repoUrl,
        description: patch.description !== undefined ? patch.description.trim() : item.description,
        status: item.kind === 'plan' ? 'unfinished' : nextStatus,
        pinned: patch.pinned !== undefined ? patch.pinned : item.pinned,
        updatedAt: iso,
        completedAt: statusChanged
          ? nextStatus === 'completed'
            ? iso
            : undefined
          : item.completedAt,
      };
    }),
  };
}

export function toggleProjectStatus(data: AppData, id: string, now = new Date()): AppData {
  const target = data.items.find((i) => i.id === id);
  if (!target || target.kind !== 'project') return data;
  const nextStatus: ProjectStatus = target.status === 'completed' ? 'unfinished' : 'completed';
  return updateRepoEntry(data, id, { status: nextStatus }, now);
}

export function togglePinEntry(data: AppData, id: string, now = new Date()): AppData {
  const iso = now.toISOString();
  const target = data.items.find((i) => i.id === id);
  if (!target) return data;
  const nextPinned = !target.pinned;
  return {
    ...data,
    items: data.items.map((item) => {
      if (item.id === id) {
        return { ...item, pinned: nextPinned, updatedAt: iso };
      }
      // Keep only one pinned project as Dashboard Focus for crisp UX
      if (nextPinned && target.kind === 'project' && item.kind === 'project' && item.pinned) {
        return { ...item, pinned: false };
      }
      return item;
    }),
  };
}

export function promotePlanToProject(data: AppData, id: string, now = new Date()): AppData {
  const iso = now.toISOString();
  return {
    ...data,
    items: data.items.map((item) => {
      if (item.id !== id || item.kind !== 'plan') return item;
      return {
        ...item,
        kind: 'project',
        status: 'unfinished',
        updatedAt: iso,
        completedAt: undefined,
      };
    }),
  };
}

export function deleteRepoEntry(data: AppData, id: string): AppData {
  return {
    ...data,
    items: data.items.filter((item) => item.id !== id),
  };
}

export function addChecklistItem(
  data: AppData,
  repoId: string,
  title: string,
  now = new Date()
): AppData {
  const cleanTitle = title.trim();
  if (!cleanTitle) return data;
  const iso = now.toISOString();
  const newItem: ChecklistItem = {
    id: createId(),
    title: cleanTitle,
    completed: false,
    createdAt: iso,
  };
  return {
    ...data,
    items: data.items.map((repo) =>
      repo.id === repoId
        ? {
            ...repo,
            checklist: [...repo.checklist, newItem],
            updatedAt: iso,
          }
        : repo
    ),
  };
}

export function toggleChecklistItem(
  data: AppData,
  repoId: string,
  itemId: string,
  now = new Date()
): AppData {
  const iso = now.toISOString();
  return {
    ...data,
    items: data.items.map((repo) => {
      if (repo.id !== repoId) return repo;
      return {
        ...repo,
        updatedAt: iso,
        checklist: repo.checklist.map((item) =>
          item.id === itemId
            ? {
                ...item,
                completed: !item.completed,
                completedAt: !item.completed ? iso : undefined,
              }
            : item
        ),
      };
    }),
  };
}

export function updateChecklistItemTitle(
  data: AppData,
  repoId: string,
  itemId: string,
  title: string,
  now = new Date()
): AppData {
  const cleanTitle = title.trim();
  if (!cleanTitle) return data;
  const iso = now.toISOString();
  return {
    ...data,
    items: data.items.map((repo) => {
      if (repo.id !== repoId) return repo;
      return {
        ...repo,
        updatedAt: iso,
        checklist: repo.checklist.map((item) =>
          item.id === itemId ? { ...item, title: cleanTitle } : item
        ),
      };
    }),
  };
}

export function deleteChecklistItem(
  data: AppData,
  repoId: string,
  itemId: string,
  now = new Date()
): AppData {
  const iso = now.toISOString();
  return {
    ...data,
    items: data.items.map((repo) => {
      if (repo.id !== repoId) return repo;
      return {
        ...repo,
        updatedAt: iso,
        checklist: repo.checklist.filter((item) => item.id !== itemId),
      };
    }),
  };
}

export function getChecklistProgress(repo: RepoEntry): ChecklistProgress {
  const total = repo.checklist.length;
  if (total === 0) {
    const completed = repo.kind === 'project' && repo.status === 'completed' ? 1 : 0;
    return {
      completed,
      total: 0,
      percent: repo.kind === 'project' && repo.status === 'completed' ? 100 : 0,
    };
  }
  const completed = repo.checklist.filter((c) => c.completed).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function filterAndSortEntries(
  items: RepoEntry[],
  options: {
    kind: 'project' | 'plan';
    statusFilter?: ProjectFilter;
    query?: string;
    sort?: SortOption;
  }
): RepoEntry[] {
  const q = (options.query ?? '').trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (item.kind !== options.kind) return false;
    if (options.kind === 'project' && options.statusFilter && options.statusFilter !== 'all') {
      if (item.status !== options.statusFilter) return false;
    }
    if (!q) return true;
    const inName = item.name.toLowerCase().includes(q);
    const inDesc = item.description.toLowerCase().includes(q);
    const inUrl = (item.repoUrl ?? '').toLowerCase().includes(q);
    const inChecklist = item.checklist.some((c) => c.title.toLowerCase().includes(q));
    return inName || inDesc || inUrl || inChecklist;
  });

  const sort = options.sort ?? 'updated';
  return [...filtered].sort((a, b) => {
    // Pinned items float first when sorting by updated
    if (sort === 'updated' && Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    switch (sort) {
      case 'name':
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      case 'newest':
        return b.createdAt.localeCompare(a.createdAt);
      case 'progress': {
        const pa = getChecklistProgress(a).percent;
        const pb = getChecklistProgress(b).percent;
        if (pb !== pa) return pb - pa;
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      case 'updated':
      default:
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });
}

export function getFocusProject(items: RepoEntry[]): RepoEntry | null {
  const unfinished = items.filter((i) => i.kind === 'project' && i.status === 'unfinished');
  if (unfinished.length === 0) {
    const anyProject = items.filter((i) => i.kind === 'project');
    if (anyProject.length === 0) return null;
    return [...anyProject].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  }
  const pinned = unfinished.find((i) => i.pinned);
  if (pinned) return pinned;
  return [...unfinished].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDashboardStats(items: RepoEntry[], now = new Date()): DashboardStats {
  const projects = items.filter((i) => i.kind === 'project');
  const plans = items.filter((i) => i.kind === 'plan');

  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const unfinishedProjects = projects.length - completedProjects;

  let totalTasks = 0;
  let completedTasks = 0;
  for (const entry of projects) {
    totalTasks += entry.checklist.length;
    completedTasks += entry.checklist.filter((c) => c.completed).length;
  }

  const projectCompletionRate =
    projects.length === 0 ? 0 : Math.round((completedProjects / projects.length) * 100);
  const taskCompletionRate =
    totalTasks === 0
      ? projectCompletionRate
      : Math.round((completedTasks / totalTasks) * 100);

  const plansWithChecklist = plans.filter((p) => p.checklist.length > 0).length;
  const planReadinessRate =
    plans.length === 0 ? 0 : Math.round((plansWithChecklist / plans.length) * 100);

  const overallProgress =
    totalTasks > 0
      ? Math.round(taskCompletionRate * 0.65 + projectCompletionRate * 0.35)
      : projectCompletionRate;

  // Build 7-day rolling activity series
  const buckets = new Map<string, DailyActivityPoint>();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const key = toLocalDateKey(d);
    buckets.set(key, {
      dateKey: key,
      label: DAY_LABELS[d.getDay()],
      tasksCompleted: 0,
      reposTouched: 0,
    });
  }

  for (const entry of items) {
    const updatedKey = toLocalDateKey(new Date(entry.updatedAt));
    const bucket = buckets.get(updatedKey);
    if (bucket) {
      bucket.reposTouched += 1;
    }
    for (const c of entry.checklist) {
      if (c.completed && c.completedAt) {
        const compKey = toLocalDateKey(new Date(c.completedAt));
        const cBucket = buckets.get(compKey);
        if (cBucket) {
          cBucket.tasksCompleted += 1;
        }
      }
    }
  }

  return {
    totalProjects: projects.length,
    unfinishedProjects,
    completedProjects,
    totalPlans: plans.length,
    totalTasks,
    completedTasks,
    taskCompletionRate,
    projectCompletionRate,
    planReadinessRate,
    overallProgress,
    weeklyActivity: Array.from(buckets.values()),
  };
}

export function validateAndSanitizeBackup(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) return null;

  const nowIso = new Date().toISOString();
  const sanitizedItems: RepoEntry[] = [];

  for (const entry of obj.items) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.name !== 'string' || !e.name.trim()) continue;
    const kind = e.kind === 'plan' ? 'plan' : 'project';
    const status: ProjectStatus =
      kind === 'plan' ? 'unfinished' : e.status === 'completed' ? 'completed' : 'unfinished';

    const checklist: ChecklistItem[] = Array.isArray(e.checklist)
      ? e.checklist
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .filter((c) => typeof c.title === 'string' && c.title.trim().length > 0)
          .map((c) => ({
            id: typeof c.id === 'string' && c.id ? c.id : createId(),
            title: String(c.title).trim(),
            completed: Boolean(c.completed),
            createdAt: typeof c.createdAt === 'string' ? c.createdAt : nowIso,
            completedAt: typeof c.completedAt === 'string' ? c.completedAt : undefined,
          }))
      : [];

    sanitizedItems.push({
      id: typeof e.id === 'string' && e.id ? e.id : createId(),
      kind,
      name: e.name.trim(),
      repoUrl: typeof e.repoUrl === 'string' ? normalizeUrl(e.repoUrl) : undefined,
      description: typeof e.description === 'string' ? e.description.trim() : '',
      status,
      pinned: Boolean(e.pinned),
      checklist,
      createdAt: typeof e.createdAt === 'string' ? e.createdAt : nowIso,
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : nowIso,
      completedAt: typeof e.completedAt === 'string' ? e.completedAt : undefined,
    });
  }

  const rawSettings = (obj.settings ?? {}) as Record<string, unknown>;
  return {
    version: 1,
    items: sanitizedItems,
    settings: {
      theme: rawSettings.theme === 'dark' ? 'dark' : 'light',
      displayName:
        typeof rawSettings.displayName === 'string' && rawSettings.displayName.trim()
          ? rawSettings.displayName.trim()
          : 'Developer',
    },
  };
}
