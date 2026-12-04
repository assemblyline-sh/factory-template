# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

The **"{{ORG_NAME}}" factory**: the lines and stations for the `{{ORG_NAME}}` org on
[Assembly Line](https://assemblyline.sh). `npm start` runs a factory session at location
`{{LOCATION}}`: it polls the Orchestrator for runs of stations on lines at that location, runs them, and
reports back.

See `README.md` for setup instructions.

### Related Repositories

- **Orchestrator** (`https://orchestrator.assemblyline.sh`) — holds line and station
  definitions, queues station runs for factory sessions, keeps a work record of every run.
- **[`@assemblyline/lib-factory`](https://github.com/assemblyline-sh/lib-factory)** — the
  runtime: `defineStation()`, `discoverStations()`, `startFactory()`, the orchestrator client,
  the conveyor, workpiece and template helpers.
- **`factory`** — ships with lib-factory: `npx factory stations list` and
  `npx factory stations run <CODE>` run this repo's stations locally
  (`npm run station -- <CODE>`).
- **`al-control`** — the control room CLI: lines, stations, workpieces and processes, in
  this repo with `-f .` or on any host (`npm install -g @assemblyline/al-control`).
- **`al-orc`** — CLI for the Orchestrator: push and pull line and station definitions, run
  stations, read work records.

## Common Development Commands

- **Development**: `npm run dev` — factory session with `NODE_ENV=development` and file
  watching. Bins live under `temp/stations/{STATION}/{input,doing,output,done,failed}/`.
- **Production**: `npm start`
- **Tests**: `npm test` — Jest (`tests/**/*.test.js`)
- **Type check**: `npm run typecheck` — JSDoc types via `jsconfig.json`

## Architecture

### Vocabulary

- **Factory** — this repo's lines and stations. A repo can hold lines at several
  locations; each factory session runs only its own location's lines.
- **Factory session** — the running process (`npm start`) at one location. At most one per
  org and location.
- **Line** — a sequence of stations that together run one SOP (e.g. `EX`). Defined in
  `.orchestrator/lines/{LINE}.json`; owns the `location`.
- **Station** — one job on a line, with a `short_code` (e.g. `EX1`), a `line` and a `config`.
  Defined in `.orchestrator/stations/{STATION}__{name}.json`; its one handler is
  `src/stations/{STATION}__{name}/station.js`, defined via `defineStation()`.
- **Run** — one execution of a station, recorded as a work record: the config it ran with
  (`config_snapshot`) and what the handler returned (`output`).
- **Workpiece** — one unit of work: a folder with a `pointer.json`, moving through bins.
- **Conveyor** — every non-head station names the bins it takes from in `conveyor.from`
  (one bin or a list; a sub-bin like `MY0/output/approved` works). The factory session moves
  each finished workpiece from there into the station's `input` within seconds.

### Station Folder Convention

Each station's handler is `src/stations/{SHORT_CODE}__{name}/station.js`, exporting a
`defineStation()` whose `code` equals the folder's `SHORT_CODE`. Only `station.js` is
discovered: EJS templates (`report.md`, `*.prompt.md`) and helpers sit next to it. A handler
shared by two stations lives in `src/shared/` and each station's `station.js` wraps it.

A station must be safe to rerun: a retry or a redo runs `execute` again from the start.

### Station Handler Pattern

See `src/stations/EX1__count_words/station.js` for a per-workpiece station and
`src/stations/EX0__intake/station.js` for a line-head.

```javascript
import { defineStation, renderLocal } from '@assemblyline/lib-factory';
import { z } from 'zod';

export default defineStation({
  code: 'MY1',
  configSchema: z.object({
    batch_size: z.number().int().positive().default(10),   // eachWorkpiece needs both
    concurrency: z.number().int().positive().default(1),
  }),

  execute: async (config, ctx) => {
    const { results, counts } = await ctx.eachWorkpiece(async (wp) => {
      /* read and write files with wp.readJson / wp.writeJson; throw to fail this workpiece */
      return {}; // → output/; { sub_bin: 'x' } → output/x/
    });
    await ctx.attachReport(renderLocal(import.meta.url, './report.md', { results }));
    return { done_count: counts.done, failed_count: counts.failed };
  },
});
```

`ctx.eachWorkpiece` takes up to `batch_size` workpieces from `input/`, runs each in `doing/`
and reports them all to the run. A throw sends that workpiece to `failed/` and the batch goes
on; `throw new StopError(msg)` stops the batch when the station itself is broken. A line-head
has no `input/`: it creates each workpiece with `ctx.seed({ dedup_key, workpiece_id | workpiece_prefix,
pointer }, fn)`, and the lib keeps its intake registry and reports what it seeded (see EX0).
The full contract is in lib-factory's README ("Working through workpieces").

### Line and Station JSON

```json
{ "code": "MY", "name": "My line", "description": "…", "location": "{{LOCATION}}" }
```

```json
{
  "short_code": "MY1",
  "line": "MY",
  "name": "do_thing",
  "is_enabled": true,
  "watch_enabled": true,
  "dependencies": ["MY0"],
  "conveyor": { "from": "MY0/output" },
  "config": {}
}
```

Push with `al-orc lines push --all && al-orc stations push --all`. A file without an `id` is
created and rewritten with the id the Orchestrator assigns.

## Configuration

Environment variables (see `.env.example`):

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `ORCHESTRATOR_API_KEY` | Yes | — | Orchestrator API key |
| `ORCHESTRATOR_API_SECRET` | Yes | — | Orchestrator API secret |
| `FACTORY_LOCATION` | Yes | — | Where this session runs (e.g. `{{LOCATION}}`); sent as `X-Location` |
| `ORCHESTRATOR_URL` | No | `https://orchestrator.assemblyline.sh` | Use `http://localhost:3000` for a local Orchestrator |
| `POLL_INTERVAL_MS` | No | `2000` | Polling frequency (ms) |

## Debugging Stations Locally

```bash
npx factory stations list
npx factory stations run MY1                       # config from its station file; output saved to temp/MY1.json
npx factory stations run MY1 --set dry_run=true    # --set changes one config key for this run
al-control lines status MY -f .
al-control workpieces watch <id> -f .
```

## Key Standards Applied

- **Variables**: snake_case (e.g., `work_record_id`, `config_snapshot`)
- **Functions**: camelCase (e.g., `attachDocument()`)
- **Station folders**: `{SHORT_CODE}__{name}` (e.g., `EX1__count_words`)
- **ES Modules**: `import`/`export` throughout, `"type": "module"` in package.json
- **Type checking**: JSDoc + `// @ts-check`
- **Tests**: Jest, ESM (`--experimental-vm-modules`)
- **Station design**: deterministic checks before AI; one narrow decision per AI call;
  attach a report at each station
