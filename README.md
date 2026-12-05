# factory-template

The starter for an [Assembly Line](https://assemblyline.sh) factory: a repo of lines and
stations that run in a factory session against the Orchestrator. Built on
[`@assemblyline/lib-factory`](https://github.com/assemblyline-sh/lib-factory). It ships one
example line, `EX`, that turns text files into workpieces and counts their words.

## How to create a new factory

### 1. Clone

```bash
git clone https://github.com/assemblyline-sh/factory-template.git factory-<name>
cd factory-<name>
```

### 2. Initialize git

```bash
rm -rf .git
git init
```

### 3. Find and replace placeholders

| Placeholder | Replace with | Example |
|---|---|---|
| `{{ORG_NAME}}` | Your org identifier (lowercase) | `acme` |
| `{{LOCATION}}` | Where this factory runs; lines at this location run here | `acme-office` |
| `{{FACTORY_NAME}}` | `factory-<name>` | `factory-acme` |
| `{{FACTORY_DESCRIPTION}}` | Short description | `Factory for the acme org` |

```bash
# macOS
grep -rl '{{ORG_NAME}}' . --exclude-dir=node_modules | xargs sed -i '' 's/{{ORG_NAME}}/acme/g'
grep -rl '{{LOCATION}}' . --exclude-dir=node_modules | xargs sed -i '' 's/{{LOCATION}}/acme-office/g'
grep -rl '{{FACTORY_NAME}}' . --exclude-dir=node_modules | xargs sed -i '' 's/{{FACTORY_NAME}}/factory-acme/g'
grep -rl '{{FACTORY_DESCRIPTION}}' . --exclude-dir=node_modules | xargs sed -i '' 's/{{FACTORY_DESCRIPTION}}/Factory for the acme org/g'
```

### 4. Install dependencies

```bash
npm install
npx factory stations list    # the example stations; `npx factory stations run` needs no account
```

### 5. Connect to the Orchestrator

1. [Sign up](https://orchestrator.assemblyline.sh/signup) and verify your email. Your account
   comes with an organisation.
2. In the Orchestrator, open **Settings → API keys** and create a key. The secret is shown
   only once.
3. Put the key and secret in `.env`:

```bash
cp .env.example .env
# ORCHESTRATOR_API_KEY=...  ORCHESTRATOR_API_SECRET=...
```

4. Install the CLIs and give al-orc the same key:

```bash
npm install -g @assemblyline/al-orc @assemblyline/al-control
al-orc config profiles add acme --api-key <key> --api-secret <secret>
al-orc status
```

### 6. Run the example line

```bash
al-orc lines import example-line.json                    # creates EX, EX0, EX1
npm run dev                                             # in a second terminal: a factory session
al-orc stations run EX0                                 # seeds 3 workpieces from samples/
al-control lines status EX -f .                         # watch them move: 2 done, 1 failed
```

`samples/empty.txt` is empty on purpose: it fails the word count and lands in
`.factory/stations/EX1/failed/` with its error. EX0 runs only when you start it, so the factory
session warns at start that nothing triggers EX0; EX1 starts by itself when EX0's output has
workpieces. Delete the `EX` line, its stations and `samples/`
when you add your own.

### 7. Start building

- Add a station's handler in `src/stations/{SHORT_CODE}__{name}/station.js` using
  `defineStation()` (see CLAUDE.md)
- Define the line and its stations in the Orchestrator, in its UI or with
  `al-orc lines create` and `al-orc stations create` (`--help` lists the fields). The
  Orchestrator holds the definitions; restart the factory session after a change it warns
  about
- Run one station on its own: `npx factory stations run <CODE>` (output in
  `.factory/runs/<CODE>.json`; attachments stay in `.factory/work_records/`)
- Run with `npm run dev` during development

### 8. Update this README

Replace this setup guide with a short factory readme:

```markdown
# {{FACTORY_NAME}}

{{FACTORY_DESCRIPTION}}. See [CLAUDE.md](CLAUDE.md) for architecture and development details.

## Quick Start

\```bash
npm install
cp .env.example .env  # fill in credentials
npm run dev
\```
```

## Template contents

```
├── CLAUDE.md                  # Factory documentation (has placeholders)
├── README.md                  # This file
├── .env.example               # Environment variables
├── example-line.json          # The example line and its stations, for al-orc lines import
├── samples/                   # Input for the example line
├── src/
│   ├── index.js               # Entry point: factory session + bin watcher
│   └── stations/              # One folder per station: station.js and its templates
├── tests/example-line.test.js # Runs the example line end to end
├── docs/
└── scripts/
```

`.factory/` is the runtime's folder, created at runtime and gitignored: the factory session
writes this location's lines and stations to `.factory/factory.json` when it starts, and the
bins live in `.factory/stations/{STATION}/{input,doing,output,done,failed}/`. It stays on the
machine that runs the factory: don't commit or sync it. `temp/` is yours, for scratch files;
the lib never writes there.
