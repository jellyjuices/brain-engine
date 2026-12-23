#!/bin/bash
fill_job() {
  "$1" --disable-warning=ExperimentalWarning --input-type=module -e '
    import { readFileSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    const [engine, label, ...pairs] = process.argv.slice(1);
    const { fillJob } = await import(pathToFileURL(`${engine}/engine/src/core/job-template.ts`).href);
    const values = Object.fromEntries(pairs.map((pair) => [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)]));
    process.stdout.write(fillJob(readFileSync(`${engine}/ops/launchd/${label}.plist`, "utf8"), values));
  ' "${@:2}"
}
