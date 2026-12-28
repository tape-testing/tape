'use strict';

var defined = require('defined');
var EventEmitter = require('events').EventEmitter;
var inherits = require('inherits');
var through = require('@ljharb/through');
var resumer = require('@ljharb/resumer');
var inspect = require('object-inspect');
var callBound = require('call-bound');
var hasOwn = require('hasown');

var filter = require('./filter');

var $exec = callBound('RegExp.prototype.exec');
var $split = callBound('String.prototype.split');
var $replace = callBound('String.prototype.replace');
/** @type {<T>(arr: T[]) => T} */
var $shift = callBound('Array.prototype.shift');
var yamlIndicators = /:|-|\?/;
var nextTick = typeof setImmediate !== 'undefined'
	? setImmediate
	: process.nextTick;

/** @import { ThroughStream as Stream } from '@ljharb/through' */
/** @import { Result } from './results' */
/** @import Test from './test' */
/** @import ResultsType from './results' */
/** @import { StreamOptions } from '../' */

/** @param {string} str */
function coalesceWhiteSpaces(str) {
	return $replace(String(str), /\s+/g, ' ');
}

/** @param {ResultsType} results */
function getNextTest(results) {
	if (!results._only) {
		return $shift(results.tests);
	}

	do {
		var t = $shift(results.tests);
		if (t && results._only === t) {
			return t;
		}
	} while (results.tests.length !== 0);

	return void undefined;
}

/** @param {string} str */
function invalidYaml(str) {
	return $exec(yamlIndicators, str) !== null;
}

/** @type {(res: Result, count: number, todoIsOK?: boolean) => string} */
function encodeResult(res, count, todoIsOK) {
	var output = '';
	output += (res.ok || (todoIsOK && res.todo) ? 'ok ' : 'not ok ') + count;
	output += res.name ? ' ' + coalesceWhiteSpaces(res.name) : '';

	if (res.skip) {
		output += ' # SKIP' + (typeof res.skip === 'string' ? ' ' + coalesceWhiteSpaces(res.skip) : '');
	} else if (res.todo) {
		output += ' # TODO' + (typeof res.todo === 'string' ? ' ' + coalesceWhiteSpaces(res.todo) : '');
	}

	output += '\n';
	if (res.ok) { return output; }

	var outer = '  ';
	var inner = outer + '  ';
	output += outer + '---\n';
	output += inner + 'operator: ' + res.operator + '\n';

	if (hasOwn(res, 'expected') || hasOwn(res, 'actual')) {
		var inspectOpts = { depth: res.objectPrintDepth, multilineStrings: !!res.multilineStrings };
		var ex = inspect(res.expected, inspectOpts);
		var ac = inspect(res.actual, inspectOpts);

		if (Math.max(ex.length, ac.length) > 65 || invalidYaml(ex) || invalidYaml(ac) || $exec(/\n/, ex + ac) !== null) {
			// with `multilineStrings`, every line of a value must be indented to stay inside its block scalar
			output += inner + 'expected: |-\n' + inner + '  ' + $replace(ex, /\n/g, '\n' + inner + '  ') + '\n';
			output += inner + 'actual: |-\n' + inner + '  ' + $replace(ac, /\n/g, '\n' + inner + '  ') + '\n';
		} else {
			output += inner + 'expected: ' + ex + '\n';
			output += inner + 'actual:   ' + ac + '\n';
		}
	}
	if (res.at) {
		output += inner + 'at: ' + res.at + '\n';
	}

	var actualStack = res.actual && (typeof res.actual === 'object' || typeof res.actual === 'function') ? /** @type {Error} */ (res.actual).stack : undefined;
	var errorStack = res.error && /** @type {Error} */ (res.error).stack;
	var stack = defined(actualStack, errorStack);
	if (stack) {
		var lines = $split(String(stack), '\n');
		output += inner + 'stack: |-\n';
		for (var i = 0; i < lines.length; i++) {
			output += inner + '  ' + lines[i] + '\n';
		}
	}

	output += outer + '...\n';
	return output;
}

/**
 * @constructor
 * @this {import('./results')}
 * @param {ConstructorParameters<typeof import('./results')>[0]} [options]
 */
function Results(options) {
	if (!(this instanceof Results)) {
		return new (/** @type {typeof import('./results')} */ (/** @type {unknown} */ (Results)))(options);
	}
	var opts = (arguments.length > 0 ? arguments[0] : options) || {};
	this.count = 0;
	this.fail = 0;
	this.pass = 0;
	this.skip = 0;
	this.todo = 0;
	this._stream = through();
	this.tests = [];
	this._only = null;
	this._isRunning = false;
	this.todoIsOK = !!opts.todoIsOK;
}

inherits(Results, EventEmitter);

/** @type {(this: ResultsType, opts?: StreamOptions) => Stream} */
Results.prototype.createStream = function (opts) {
	if (!opts) { opts = {}; }
	var self = this;
	/** @type {Stream} */ var output;
	var testId = 0;
	if (opts.objectMode) {
		output = through();
		/** @type {(t: Test, extra?: unknown) => void} */
		var ontest = function (t, extra) { // eslint-disable-line func-style
			var id = testId++;
			t.once('prerun', function () {
				/** @type {Omit<Result, 'ok' | 'operator' | 'test'> & { parent?: unknown }} */
				var row = {
					type: 'test',
					name: t.name,
					id: id,
					skip: t._skip,
					todo: t._todo
				};
				if (extra && typeof extra === 'object' && 'parent' in extra && hasOwn(extra, 'parent')) {
					row.parent = extra.parent;
				}
				output.queue(row);
			});
			t.on('test', /** @param {Test} st */ function (st) {
				ontest(st, { parent: id });
			});
			t.on('result', /** @param {Result} res */ function (res) {
				if (res && typeof res === 'object') {
					res.test = id;
					res.type = 'assert';
				}
				output.queue(res);
			});
			t.on('end', function () {
				output.queue({ type: 'end', test: id });
			});
		};
		// tests queued before this stream was created (eg, between `tape.wait()` and `tape.run()`) have already been pushed
		for (var i = 0; i < self.tests.length; i++) {
			ontest(self.tests[i]);
		}
		self.on('_push', ontest);
		var endOutput = function () { output.queue(null); }; // eslint-disable-line func-style
		self.on('done', endOutput);
		// the `exit` handler closes the results without `done` ever firing, eg if a test calls `process.exit()`
		self.on('_close', endOutput);
	} else {
		output = resumer();
		output.queue('TAP version 13\n');
		self._stream.pipe(/** @type {NodeJS.WritableStream} */ (output));
	}

	if (!this._isRunning) {
		this._isRunning = true;
		nextTick(function next() {
			var t;
			while (t = getNextTest(self)) {
				t.run();
				if (!t.ended) {
					t.once('end', function () { nextTick(next); });
					return;
				}
			}
			self.emit('done');
		});
	}

	return output;
};

/** @type {import('./results')['push']} */
Results.prototype.push = function (t) {
	filter.apply(t);
	this.tests[this.tests.length] = t;
	this._watch(t);
	this.emit('_push', t);
};

/** @type {import('./results')['only']} */
Results.prototype.only = function (t) {
	this._only = t;
};

/** @type {import('./results')['_watch']} */
Results.prototype._watch = function (t) {
	var self = this;
	/** @param {string} s */ function write(s) { self._stream.queue(s); }

	t.once('prerun', function () {
		var premsg = '';
		var postmsg = '';
		if (t._skip) {
			premsg = 'SKIP ';
			postmsg = typeof t._skip === 'string' ? ' ' + coalesceWhiteSpaces(t._skip) : '';
		} else if (t._todo) {
			premsg = 'TODO ';
		}
		write('# ' + premsg + coalesceWhiteSpaces(t.name) + postmsg + '\n');
	});

	t.on('result', /** @param {Result | string} res */ function (res) {
		if (typeof res === 'string') {
			write('# ' + res + '\n');
			return;
		}
		write(encodeResult(res, self.count + 1, self.todoIsOK));
		self.count++;

		if (res.skip) {
			self.skip++;
		} else if (res.todo) {
			self.todo++;
		}
		if (res.ok || res.todo) {
			self.pass++;
		} else {
			self.fail++;
			self.emit('fail');
		}
	});

	t.on('test', /** @param {Test} st */ function (st) { self._watch(st); });
};

/** @type {import('./results')['close']} */
Results.prototype.close = function () {
	var self = this;
	if (self.closed) { self._stream.emit('error', new Error('ALREADY CLOSED')); }
	self.closed = true;

	/** @param {string} s */
	function write(s) { self._stream.queue(s); }

	write('\n1..' + self.count + '\n');
	write('# tests ' + self.count + '\n');
	write('# pass  ' + self.pass + '\n');
	if (self.skip) { write('# skip  ' + self.skip + '\n'); }
	if (self.todo) { write('# todo  ' + self.todo + '\n'); }
	if (self.fail) {
		write('# fail  ' + self.fail + '\n');
	} else {
		write('\n# ok\n');
	}

	self._stream.queue(null);
	self.emit('_close');
};

module.exports = Results;
