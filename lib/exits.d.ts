import type Results from './results';

/** a harness will call `finish` when the process exits */
export function manage(results: Results): void;

/** a managed harness is done exiting, with this exit code */
export function finish(code: number): void;

/** on exit, fail if this harness has tests, but never started */
export function watch(results: Results): void;
