import through from '@ljharb/through';
import type { EventEmitter } from 'events';

import type { StreamOptions } from '../';
import type { Doc, Subtests } from './subtests';
import Test = require('./test');

declare class Results extends EventEmitter {
    constructor(options?: { todoIsOK?: boolean });

    count: number;
    fail: number;
    pass: number;
    tests: Test[];
    skip: number;
    todo: number;
    todoIsOK: boolean;
    closed?: boolean;

    _hasTextStream: boolean;
    _isRunning: boolean;
    _only: Test | null;
    _stream: through.ThroughStream;
    _subtests?: Subtests;
    _tapVersion: 13 | 14;

    close(this: Results): void;
    createStream(this: Results, opts?: StreamOptions): through.ThroughStream;
    only(this: Results, t: Test): void;
    push(this: Results, t: Test): void;

    /** the process is exiting with a failure, without closing the harness */
    _crash(this: Results): void;
    _watch(this: Results, t: Test, parent?: Doc): void;
}

declare namespace Results {
    export type Operator = string;

    export type Result = {
        id: number;
        ok: boolean;
        skip: unknown;
        todo: unknown;
        name?: string;
        operator: undefined | Operator;
        objectPrintDepth?: number;
        multilineStrings?: boolean;
        actual?: unknown;
        expected?: unknown;
        error?: unknown;
        functionName?: string;
        file?: string;
        line?: number;
        column?: number;
        at?: string;
		test: unknown;
		type: 'test' | 'assert' | 'end';
    };
}

export = Results;
