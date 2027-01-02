import type { Result } from './results';
import Test = require('./test');

/** a TAP document; `test` and `parent` are only missing on the root, which is always open */
export type Doc = {
	test?: Test;
	parent?: Doc;
	/** started, and its closing test point has not been written yet */
	open: boolean;
	ended: boolean;
	/** the ancestor whose failure ended it, or the root if the process crashed; missing if it ended by itself */
	interruptedBy?: Doc;
	count: number;
	/** has a failure that is not a TODO */
	failed: boolean;
	/** has any failure, including a TODO */
	notOK: boolean;
	/** what has not been written yet, in order */
	items: (Doc | Point | string)[];
};

export type Point = Pick<Result, 'ok' | 'skip' | 'todo' | 'name'> | Result;

export type Subtests = {
	add(t: Test, parent?: Doc): Doc;
	start(doc: Doc): void;
	result(doc: Doc, res: Result | string): void;
	end(doc: Doc): void;
	/** ends every running test, and returns the number of top-level test points */
	close(): number;
	/** the process is crashing: fails every running test, so that everything reported so far is written */
	crash(): void;
};

/** formats a name, or a reason, for a line of TAP 14 */
export function escape(str: unknown): string;

export function create(write: (str: string) => void, encode: (point: Point, count: number) => string): Subtests;
