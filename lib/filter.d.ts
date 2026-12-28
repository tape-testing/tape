import type Test from './test';

/** skip this top-level test if its name does not contain `NODE_TAPE_FILTER` */
export function apply(t: Test): void;

/** on exit, report when the filter left nothing to run; returns whether that is a failure */
export function report(): boolean;
