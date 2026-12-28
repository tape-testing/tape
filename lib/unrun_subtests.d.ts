import type Test from './test';

type Queued = { parent: Test; subtest: Test }[];

/** keep `subtest` in `queued` until it runs */
export function track(queued: Queued, parent: Test, subtest: Test): void;

/** on exit, report the subtests that never ran, in the output of their parent, or on stderr if the output has ended; returns whether that is a failure */
export function report(queued: Queued, outputEnded: boolean): boolean;
