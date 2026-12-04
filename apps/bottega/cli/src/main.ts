#!/usr/bin/env node
import { createProcessContext } from './context/process.js';
import { subsystems } from './registry.js';
import { run } from './run.js';

// exitCode, not exit(): the process ends once its output has been written.
process.exitCode = await run(
	process.argv.slice(2),
	createProcessContext(),
	subsystems,
);
