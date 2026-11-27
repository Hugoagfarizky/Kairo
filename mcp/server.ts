import * as crypto from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  createEntryRecord,
  findChecklistItem,
  findRepo,
  normalizeUrl,
  readStore,
  resolveDataFilePath,
  summarizeRepo,
  writeStoreAtomic,
} from './storage.js';

const server = new McpServer({
  name: 'kairo',
  version: '1.0.0',
});

function jsonText(payload: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function errorText(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

// 1. list_repos
server.tool(
  'list_repos',
  'Melihat daftar Project Repo (Belum Selesai / Selesai) dan/atau Rencana Repo dari aplikasi desktop RepoChecklist.',
  {
    kind: z
      .enum(['all', 'project', 'plan'])
      .optional()
      .default('all')
      .describe('Filter jenis: project (repo aktif/selesai), plan (rencana repo baru), atau all'),
    status: z
      .enum(['all', 'unfinished', 'completed'])
      .optional()
      .default('all')
      .describe('Khusus project: unfinished (belum selesai), completed (selesai), atau all'),
    query: z.string().optional().describe('Kata kunci pencarian opsional (nama, catatan, atau sub-task)'),
  },
  async ({ kind, status, query }) => {
    const data = await readStore();
    const q = (query ?? '').trim().toLowerCase();

    const filtered = data.items.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (item.kind === 'project' && status !== 'all' && item.status !== status) return false;
      if (kind === 'all' && status !== 'all' && item.kind === 'plan') return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.repoUrl ?? '').toLowerCase().includes(q) ||
        item.checklist.some((c) => c.title.toLowerCase().includes(q))
      );
    });

    const projects = data.items.filter((i) => i.kind === 'project');
    const summary = {
      dataFile: resolveDataFilePath(),
      counts: {
        totalProjects: projects.length,
        unfinishedProjects: projects.filter((p) => p.status === 'unfinished').length,
        completedProjects: projects.filter((p) => p.status === 'completed').length,
        totalPlans: data.items.filter((i) => i.kind === 'plan').length,
      },
      matched: filtered.length,
      items: filtered.map(summarizeRepo),
    };

    return jsonText(summary);
  }
);

// 2. get_repo
server.tool(
  'get_repo',
  'Melihat detail lengkap beserta seluruh daftar checklist sub-task dari satu Project Repo atau Rencana Repo.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo (exact atau sebagian nama)'),
  },
  async ({ id, name }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');
    return jsonText(repo);
  }
);

// 3. add_repo
server.tool(
  'add_repo',
  'Menambahkan Project Repo baru atau Rencana Repo baru ke RepoChecklist (langsung tersinkron ke aplikasi desktop).',
  {
    kind: z
      .enum(['project', 'plan'])
      .optional()
      .default('project')
      .describe('"project" untuk repo GitHub yang sedang/sudah dibuat, "plan" untuk rencana repo baru'),
    name: z.string().min(1).describe('Nama repo atau judul rencana'),
    repoUrl: z.string().optional().describe('URL GitHub opsional'),
    description: z.string().optional().describe('Deskripsi singkat atau catatan terakhir sampai mana'),
    status: z
      .enum(['unfinished', 'completed'])
      .optional()
      .default('unfinished')
      .describe('Status awal untuk kind="project"'),
    checklist: z
      .array(z.string())
      .optional()
      .describe('Daftar sub-task checklist awal (opsional)'),
  },
  async ({ kind, name, repoUrl, description, status, checklist }) => {
    const data = await readStore();
    const created = createEntryRecord({
      kind,
      name,
      repoUrl,
      description,
      status,
      checklist,
    });
    data.items = [created, ...data.items];
    await writeStoreAtomic(data);
    return jsonText({ ok: true, created: summarizeRepo(created) });
  }
);

// 4. update_repo
server.tool(
  'update_repo',
  'Memperbarui nama, link GitHub, catatan ("terakhir sampai mana"), status (unfinished/completed), atau pin dashboard dari suatu repo.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo saat ini untuk pencarian'),
    newName: z.string().optional().describe('Nama baru (opsional)'),
    repoUrl: z.string().optional().describe('URL GitHub baru (kosongkan string untuk menghapus)'),
    description: z.string().optional().describe('Catatan / deskripsi baru'),
    status: z.enum(['unfinished', 'completed']).optional().describe('Status baru (khusus project)'),
    pinned: z.boolean().optional().describe('Pin sebagai Fokus Checklist di Dashboard'),
  },
  async ({ id, name, newName, repoUrl, description, status, pinned }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');

    const now = new Date().toISOString();
    if (newName !== undefined && newName.trim()) repo.name = newName.trim();
    if (repoUrl !== undefined) repo.repoUrl = normalizeUrl(repoUrl);
    if (description !== undefined) repo.description = description.trim();
    if (status !== undefined && repo.kind === 'project') {
      const changed = status !== repo.status;
      repo.status = status;
      if (changed) {
        repo.completedAt = status === 'completed' ? now : undefined;
      }
    }
    if (pinned !== undefined) {
      if (pinned && repo.kind === 'project') {
        for (const item of data.items) {
          if (item.kind === 'project') item.pinned = false;
        }
      }
      repo.pinned = pinned;
    }
    repo.updatedAt = now;

    await writeStoreAtomic(data);
    return jsonText({ ok: true, updated: summarizeRepo(repo) });
  }
);

// 5. promote_plan
server.tool(
  'promote_plan',
  'Memindahkan Rencana Repo menjadi Project Repo aktif (status Belum Selesai) dengan mempertahankan seluruh checklist fiturnya.',
  {
    id: z.string().optional().describe('ID unik rencana repo'),
    name: z.string().optional().describe('Nama rencana repo'),
    repoUrl: z.string().optional().describe('Opsional: langsung tambahkan URL GitHub repo baru'),
  },
  async ({ id, name, repoUrl }) => {
    const data = await readStore();
    const plans = data.items.filter((i) => i.kind === 'plan');
    const { repo, error } = findRepo(plans, { id, name });
    if (!repo) return errorText(error ?? 'Rencana repo tidak ditemukan.');

    repo.kind = 'project';
    repo.status = 'unfinished';
    repo.completedAt = undefined;
    if (repoUrl !== undefined) repo.repoUrl = normalizeUrl(repoUrl);
    repo.updatedAt = new Date().toISOString();

    await writeStoreAtomic(data);
    return jsonText({ ok: true, promoted: summarizeRepo(repo) });
  }
);

// 6. delete_repo
server.tool(
  'delete_repo',
  'Menghapus sebuah Project Repo atau Rencana Repo dari RepoChecklist.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo'),
  },
  async ({ id, name }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');

    data.items = data.items.filter((i) => i.id !== repo.id);
    await writeStoreAtomic(data);
    return jsonText({ ok: true, deleted: { id: repo.id, name: repo.name, kind: repo.kind } });
  }
);

// 7. add_checklist_item
server.tool(
  'add_checklist_item',
  'Menambahkan satu atau beberapa sub-task checklist baru ke dalam sebuah Project Repo atau Rencana Repo.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo'),
    titles: z
      .array(z.string().min(1))
      .min(1)
      .describe('Daftar judul sub-task yang ingin ditambahkan'),
  },
  async ({ id, name, titles }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');

    const now = new Date().toISOString();
    const added = titles
      .map((t) => t.trim())
      .filter(Boolean)
      .map((title) => ({
        id: crypto.randomUUID(),
        title,
        completed: false,
        createdAt: now,
      }));

    repo.checklist.push(...added);
    repo.updatedAt = now;
    await writeStoreAtomic(data);
    return jsonText({ ok: true, repo: summarizeRepo(repo), added });
  }
);

// 8. toggle_checklist_item
server.tool(
  'toggle_checklist_item',
  'Mencentang (selesai) atau membatalkan centang pada sub-task checklist di dalam suatu repo.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo'),
    itemId: z.string().optional().describe('ID sub-task checklist'),
    itemTitle: z.string().optional().describe('Judul sub-task checklist (exact atau sebagian)'),
    completed: z
      .boolean()
      .optional()
      .describe('Set eksplisit true (selesai) / false (belum). Kosongkan untuk toggle.'),
  },
  async ({ id, name, itemId, itemTitle, completed }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');

    const foundItem = findChecklistItem(repo, { itemId, itemTitle });
    if (!foundItem.item) return errorText(foundItem.error ?? 'Sub-task tidak ditemukan.');

    const now = new Date().toISOString();
    const nextCompleted = completed !== undefined ? completed : !foundItem.item.completed;
    foundItem.item.completed = nextCompleted;
    foundItem.item.completedAt = nextCompleted ? now : undefined;
    repo.updatedAt = now;

    await writeStoreAtomic(data);
    return jsonText({
      ok: true,
      item: foundItem.item,
      repo: summarizeRepo(repo),
    });
  }
);

// 9. delete_checklist_item
server.tool(
  'delete_checklist_item',
  'Menghapus sebuah sub-task checklist dari suatu repo.',
  {
    id: z.string().optional().describe('ID unik repo'),
    name: z.string().optional().describe('Nama repo'),
    itemId: z.string().optional().describe('ID sub-task checklist'),
    itemTitle: z.string().optional().describe('Judul sub-task checklist'),
  },
  async ({ id, name, itemId, itemTitle }) => {
    const data = await readStore();
    const { repo, error } = findRepo(data.items, { id, name });
    if (!repo) return errorText(error ?? 'Repo tidak ditemukan.');

    const foundItem = findChecklistItem(repo, { itemId, itemTitle });
    if (!foundItem.item) return errorText(foundItem.error ?? 'Sub-task tidak ditemukan.');

    repo.checklist = repo.checklist.filter((c) => c.id !== foundItem.item!.id);
    repo.updatedAt = new Date().toISOString();
    await writeStoreAtomic(data);
    return jsonText({
      ok: true,
      deletedItem: foundItem.item,
      repo: summarizeRepo(repo),
    });
  }
);

// MCP Resource: live snapshot of Kairo data
server.resource('kairo-data', 'kairo://data', async (uri) => {
  const data = await readStore();
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('RepoChecklist MCP Server fatal error:', err);
  process.exit(1);
});
