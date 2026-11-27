export type ItemKind = 'project' | 'plan';
export type ProjectStatus = 'unfinished' | 'completed';
export type ThemeMode = 'light' | 'dark';
export type NavSection = 'dashboard' | 'projects' | 'plans';
export type ProjectFilter = 'all' | 'unfinished' | 'completed';
export type SortOption = 'updated' | 'newest' | 'name' | 'progress';
export type ViewMode = 'grid' | 'list';

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface RepoEntry {
  id: string;
  kind: ItemKind;
  name: string;
  repoUrl?: string;
  description: string;
  status: ProjectStatus;
  pinned?: boolean;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  displayName: string;
}

export interface AppData {
  version: 1;
  items: RepoEntry[];
  settings: AppSettings;
}

export interface CreateRepoInput {
  kind: ItemKind;
  name: string;
  repoUrl?: string;
  description?: string;
  status?: ProjectStatus;
  initialChecklist?: string[];
}

export interface UpdateRepoInput {
  name?: string;
  repoUrl?: string;
  description?: string;
  status?: ProjectStatus;
  pinned?: boolean;
}

export interface ChecklistProgress {
  completed: number;
  total: number;
  percent: number;
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  tasksCompleted: number;
  reposTouched: number;
}

export interface DashboardStats {
  totalProjects: number;
  unfinishedProjects: number;
  completedProjects: number;
  totalPlans: number;
  totalTasks: number;
  completedTasks: number;
  taskCompletionRate: number;
  projectCompletionRate: number;
  planReadinessRate: number;
  overallProgress: number;
  weeklyActivity: DailyActivityPoint[];
}
