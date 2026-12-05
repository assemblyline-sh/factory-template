# factory-template

The starter repo for an [Assembly Line](https://assemblyline.sh) factory: stations built on
[lib-factory](https://github.com/assemblyline-sh/lib-factory) that run in a factory session
against the Orchestrator. It ships one example line, `EX`, that turns the text files in
`samples/` into workpieces and counts their words (`example-line.json`, `src/stations/`,
`tests/example-line.test.js`).

## Install

```bash
git clone https://github.com/assemblyline-sh/factory-template.git factory-acme
cd factory-acme
rm -rf .git && git init
```

Replace the placeholders `{{ORG_NAME}}`, `{{LOCATION}}`, `{{FACTORY_NAME}}` and
`{{FACTORY_DESCRIPTION}}` (the [quickstart](https://assemblyline.sh/docs/quickstart) has the
command), then:

```bash
cp .env.example .env
npm install
npx factory stations list
```

## Example

Run the example line. It needs an Orchestrator account: put its API key and secret in `.env`
and give al-orc the same key ([quickstart, section 4](https://assemblyline.sh/docs/quickstart)).

```bash
al-orc lines import example-line.json   # creates EX, EX0, EX1
npm start                               # in a second terminal: the factory session
al-orc stations run EX0                 # seeds 3 workpieces from samples/
al-control lines status EX -f .         # 2 done, 1 failed
```

`samples/empty.txt` is empty on purpose: it fails the word count and lands in
`.factory/stations/EX1/failed/` with its error. Delete the `EX` line, its stations and
`samples/` when you add your own, and replace this README with your factory's.

## Docs

- [Quickstart](https://assemblyline.sh/docs/quickstart): from this template to a running station
- [Lay out a factory repo and define its lines](https://assemblyline.sh/docs/guides/factory-repo)
- [Write a station](https://assemblyline.sh/docs/guides/write-a-station) and the
  [reference](https://assemblyline.sh/docs/reference)
- For agents: [assemblyline.sh/llms.txt](https://assemblyline.sh/llms.txt), and
  [CLAUDE.md](CLAUDE.md) for working in this repo
