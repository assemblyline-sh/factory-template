# EX — Example: word count

The template's example line. It turns each text file in `samples/` into a workpiece and counts
its words. An empty file fails the count, so the line shows both a finished and a failed
workpiece. Delete the line, its stations, `samples/` and this note when you add your own lines.

**In scope:** one workpiece per text file, its word count.
**Out of scope:** everything else; it exists to show the shape of a line.

## Flow

```mermaid
flowchart LR
  S[(samples/*.txt)] -->|run by hand| EX0[EX0<br/>Intake]
  EX0 -->|output/| EX1[EX1<br/>Count words]
  EX1 -->|output/: end of the line| D[(done)]
  EX1 -.->|empty file| F[(failed/)]
```

## The workpiece

One text file, named after it (`samples/stations.txt` → `stations`). `pointer.json` holds the
source path; EX0 copies the file in as `document.txt`; EX1 adds `result.json` (`{ words }`).

## Stations

### EX0 — Intake

| | |
|---|---|
| **Trigger** | By hand (`al-orc stations run EX0`); cron `*/5 * * * *` defined but off |
| **Reads** | The `.txt` files in `source_dir` |
| **Writes** | One `EX0/output/<name>/` per new file; its intake registry (`ctx.seed`) |
| **Uses AI** | No |

`ctx.seed` keys each file on its path, so a file already taken in is skipped on the next run.

### EX1 — Count words

| | |
|---|---|
| **Trigger** | Auto-drain, conveyor from `EX0/output` |
| **Reads** | `document.txt` |
| **Writes** | `result.json`; the workpiece to `output/`, or `failed/` when the document is empty |
| **Uses AI** | No |

`output/` is the end of the line: no station takes from it.

## Configuration

| Key | Station | Meaning |
|---|---|---|
| `source_dir` | EX0 | Folder of `.txt` files, relative to the factory root (`samples`) |
| `batch_size`, `concurrency` | EX1 | Most workpieces per run (10), and at once (1) |

No environment variables beyond the factory session's own (`.env.example`).

## Failures and re-runs

An empty file fails EX1 with `Empty document: nothing to count` and lands in
`.factory/stations/EX1/failed/<name>/` with `error.txt`. Rerunning either station is safe: EX0
skips files it has seen, and EX1 only reads and writes inside the workpiece.

## Known limitations

1. **A file edited after intake isn't taken in again**: the registry keys on the path, not the
   content.

## Related Notes

- [A note per line](https://github.com/alexjv89/engineering-standards/blob/main/assembly-line/a-note-per-line.md)
- [Lay out a factory repo](https://assemblyline.sh/docs/guides/factory-repo)
