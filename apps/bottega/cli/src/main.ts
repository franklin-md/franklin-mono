#!/usr/bin/env node
import { createProcessContext } from './context/process.js';
import { subsystems } from './registry.js';
import { run } from './run.js';

// Node puts the executable and entry script before the arguments typed after `bot`.
const userArgs = process.argv.slice(2);
// Setting exitCode lets the process finish writing its output.
process.exitCode = await run(userArgs, createProcessContext(), subsystems);
