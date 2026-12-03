// @ts-check
import { defineStation, countWords, renderLocal } from '@assemblyline/lib-factory';
import { z } from 'zod';

export default defineStation({
  code: 'EX1',
  configSchema: z.object({
    batch_size: z.number().int().positive().default(10).describe('Most workpieces taken from input per run'),
    concurrency: z.number().int().positive().default(1).describe('Workpieces worked on at once'),
  }),

  execute: async (config, ctx) => {
    const { results, counts } = await ctx.eachWorkpiece(async (wp) => {
      const words = countWords(wp.readText('document.txt'));
      if (words === 0) throw new Error('Empty document: nothing to count');
      wp.writeJson('result.json', { words });
      return { words };
    });

    await ctx.attachReport(renderLocal(import.meta.url, './report.md', { results }));
    return { done_count: counts.done, failed_count: counts.failed };
  },
});
