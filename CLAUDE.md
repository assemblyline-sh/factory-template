# CLAUDE.md

@README.md

This file only points. Each fact about this factory has one home, listed below. Write a new
fact in its home, not here.

- **What the factory is, how to start it:** `README.md` (imported above). Commands: the
  `scripts` in `package.json`.
- **Its lines:** `docs/lines/`, one note per line family (`ls docs/lines`): what the line does,
  its flow, stations, configuration and failures. Read a line's note before you change its
  stations.
- **How it works, and the rules its code must keep:** read the notes for an area before you
  change code there.
  - The base every factory shares (the repo layout, stations and `ctx`, the factory session,
    the `.factory/` folder, `al-orc`, `al-control`, `npx factory`): the Assembly Line docs,
    https://assemblyline.sh/docs (for agents: https://assemblyline.sh/llms.txt).
  - What is this factory's own: its `docs/architecture/`, and the doc comment at the top of
    each module in `src/utils/`.
- **Everything else:** `docs/`, one folder per kind (`decisions/`, `wip/`, `issues/`).
  `ls docs/` shows which this factory has.
- **How to work, and which role does what:** `~/.claude/CLAUDE.md`.
