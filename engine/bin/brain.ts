#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
import { main } from "../src/interface/cli.ts";
import { doctorCommand } from "../src/core/doctor.ts";

const run = process.argv[2] === "doctor" ? doctorCommand() : main();

run.then(
  (code) => process.exit(code),
  (err: Error) => {
    process.stderr.write(`brain: ${err.message}\n`);
    process.exit(1);
  },
);
