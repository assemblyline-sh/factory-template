// @ts-check
import { defineStation, renderLocal } from '@assemblyline/lib-factory';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

export default defineStation({
  code: 'EX0',
  configSchema: z.object({
    source_dir: z.string().describe('Folder of .txt files, relative to the factory root'),
  }),

  // A line head: one workpiece per text file. ctx.seed skips a file it has seen (its
  // dedup_key is in the registry), builds the workpiece out of sight, writes pointer.json,
  // moves it into EX0/output/, and reports it to the run.
  execute: async (config, ctx) => {
    const files = fs.existsSync(config.source_dir)
      ? fs.readdirSync(config.source_dir).filter((f) => f.endsWith('.txt')).sort()
      : [];

    /** @type {string[]} */
    const seeded = [];
    let seen_count = 0;
    for (const file of files) {
      const source_file = path.join(config.source_dir, file);
      const result = await ctx.seed(
        { dedup_key: source_file, workpiece_id: path.basename(file, '.txt'), pointer: { source_file } },
        async (wp) => {
          fs.copyFileSync(source_file, path.join(wp.dir, 'document.txt'));
        },
      );
      if (result.status === 'seeded') seeded.push(result.workpiece_id);
      if (result.status === 'seen') seen_count += 1;
    }

    await ctx.attachReport(renderLocal(import.meta.url, './report.md', { seeded, seen_count, source_dir: config.source_dir }));
    return { seeded_count: seeded.length, seen_count };
  },
});
