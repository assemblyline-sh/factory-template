# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

The **"{{ORG_NAME}}" factory**: the lines and stations for the `{{ORG_NAME}}` org on
[Assembly Line](https://assemblyline.sh). `npm start` runs a factory session at location
`{{LOCATION}}`: it polls the Orchestrator for runs of stations on lines at that location, runs them, and
reports back.

Each line has a note in `docs/lines/<LINE>.md`: what it does, its flow, its stations, their
config and failures, written from the code (`docs/lines/EX.md` for the example line). Work in
flight is in `docs/wip/`, problems noticed in `docs/issues/`.

See `README.md` for setup instructions.

### Related Repositories

- **Orchestrator** (`https://orchestrator.assemblyline.sh`) — holds the line and station
  definitions (the only copy), queues station runs for factory sessions, keeps a work record
  of every run.
- **[`@assemblyline/lib-factory`](https://github.com/assemblyline-sh/lib-factory)** — the
  runtime: `defineStation()`, `discoverStations()`, `startFactory()`, the orchestrator client,
  the conveyor, workpiece and template helpers.
- **`factory`** — ships with lib-factory: `npx factory stations list` and
  `npx factory stations run <CODE>` run this repo's stations locally
  (`npm run station -- <CODE>`).
- **`al-control`** — the control room CLI: lines, stations, workpieces and processes, in
  this repo with `-f .` or on any host (`npm install -g @assemblyline/al-control`).
- **`al-orc`** — CLI for the Orchestrator: create and edit lines and stations, run stations,
  read work records.

## Common Development Commands

- **Development**: `npm run dev` — factory session with `NODE_ENV=development` and file
  watching. Bins live under `.factory/stations/{STATION}/{input,doing,output,done,failed}/`.
- **Production**: `npm start`
- **Tests**: `npm test` — Jest (`tests/**/*.test.js`)
- **Type check**: `npm run typecheck` — JSDoc types via `jsconfig.json`

## Architecture

### Vocabulary

- **Factory** — this repo's lines and stations. A repo can hold lines at several
  locations; each factory session runs only its own location's lines.
- **Factory session** — the running process (`npm start`) at one location. At most one per
  org and location.
- **Line** — a sequence of stations that together run one SOP (e.g. `EX`). Defined in the
  Orchestrator; owns the `location`.
- **Station** — one job on a line, with a `short_code` (e.g. `EX1`), a `line` and a `config`.
  Defined in the Orchestrator; its one handler is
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
A line-head that reads a source in windows keeps its place with `ctx.cursor.get()` /
`ctx.cursor.set(value)`, saved only when the run ends cleanly; it must give each seed a
`dedup_key`. A station whose work is CPU-heavy sets `isolate: true` in `defineStation`, so
each run gets its own process. The full contract: https://assemblyline.sh/docs/reference/station-context
and https://assemblyline.sh/docs/reference/station-definition.

### Defining lines and stations

The Orchestrator holds every line and station definition. The factory session reads this
location's at start and writes them to `.factory/factory.json` (in the runtime folder,
generated and gitignored), so a change takes effect when the session restarts; al-orc and
the Orchestrator UI say when one needs a restart.

```bash
al-orc lines create MY --name "My line" --location {{LOCATION}}
al-orc stations create MY0 --line MY --name intake --schedule "0 * * * *" --schedule-enabled
al-orc stations create MY1 --line MY --name do_thing --from MY0/output --auto-drain-enabled
al-orc stations edit MY1 --set batch_size=20
```

A station takes from the bins in `conveyor.from` (`--from`). `schedule_enabled` runs it on
its cron; `auto_drain_enabled` runs it whenever work waits in its `input/` (or, for a
line-head, in its `config.watch_path`). To copy a line to another org or code, use
`al-orc lines export` and `al-orc lines import`; `example-line.json` is such an export.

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
npx factory stations run MY1                       # config from the Orchestrator; output saved to .factory/runs/MY1.json
npx factory stations run MY1 --set dry_run=true    # --set changes one config key for this run
npx factory stations run MY1 --empty               # no config from the Orchestrator (no account needed)
al-control lines status MY -f .
al-control workpieces watch <id> -f .
```

A local run first conveys the station's `conveyor.from` bins into its `input/` once, then runs
the handler in this process (even with `isolate: true`). A line-head's local run writes its
real intake registry, cursor and `output/`.

## Key Standards Applied

- **Variables**: snake_case (e.g., `work_record_id`, `config_snapshot`)
- **Functions**: camelCase (e.g., `attachDocument()`)
- **Station folders**: `{SHORT_CODE}__{name}` (e.g., `EX1__count_words`)
- **ES Modules**: `import`/`export` throughout, `"type": "module"` in package.json
- **Type checking**: JSDoc + `// @ts-check`
- **Tests**: Jest, ESM (`--experimental-vm-modules`)
- **Station design**: deterministic checks before AI; one narrow decision per AI call;
  attach a report at each station
