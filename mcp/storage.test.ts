import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createEntryRecord,
  findChecklistItem,
  findRepo,
  readStore,
  summarizeRepo,
  writeStoreAtomic,
} from './storage';

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('MCP storage helpers', () => {
  it('reads defaults when missing and atomically persists entries', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rc-mcp-test-'));
    tempDirs.push(dir);
    const dataFile = path.join(dir, 'data.json');

    const initial = await readStore(dataFile);
    expect(initial.items).toHaveLength(0);

    const created = createEntryRecord({
      kind: 'project',
      name: 'billing-service',
      repoUrl: 'github.com/me/billing-service',
      description: 'Belum selesai export CSV',
      checklist: ['Setup API', 'Export CSV'],
    });
    initial.items.push(created);
    await writeStoreAtomic(initial, dataFile);

    const reloaded = await readStore(dataFile);
    expect(reloaded.items).toHaveLength(1);
    expect(reloaded.items[0].repoUrl).toBe('https://github.com/me/billing-service');

    const foundRepo = findRepo(reloaded.items, { name: 'billing' });
    expect(foundRepo.repo?.id).toBe(created.id);

    const foundItem = findChecklistItem(foundRepo.repo!, { itemTitle: 'csv' });
    expect(foundItem.item?.title).toBe('Export CSV');

    expect(summarizeRepo(foundRepo.repo!).checklistProgress).toBe('0/2 (0%)');
  });
});
