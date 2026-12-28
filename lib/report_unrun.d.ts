import type Results from './results';

declare function reportUnrun(results: Results, reason: string): boolean;

export = reportUnrun;
