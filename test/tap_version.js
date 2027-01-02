'use strict';

var tape = require('../');
var tap = require('tap');
var assign = require('object.assign');
var concat = require('concat-stream');
var execFile = require('child_process').execFile;
var path = require('path');

var common = require('./common');

/** @typedef {{ same: (a: unknown, b: unknown) => void, end: () => void }} TT */

/**
 * the environment variable is read when a harness is created
 *
 * @type {(value: string | undefined, conf?: import('../').HarnessConfig) => ReturnType<typeof tape.createHarness>}
 */
function createHarness(value, conf) {
	var original = process.env.NODE_TAPE_TAP_VERSION;
	if (typeof value === 'undefined') {
		delete process.env.NODE_TAPE_TAP_VERSION;
	} else {
		process.env.NODE_TAPE_TAP_VERSION = value;
	}
	try {
		return tape.createHarness(conf);
	} finally {
		if (typeof original === 'undefined') {
			delete process.env.NODE_TAPE_TAP_VERSION;
		} else {
			process.env.NODE_TAPE_TAP_VERSION = original;
		}
	}
}

/**
 * compares everything but the diagnostics
 *
 * @type {(tt: TT, addTests: (test: ReturnType<typeof tape.createHarness>) => void, expected: string[], version?: string) => void}
 */
function check(tt, addTests, expected, version) {
	var test = createHarness(version || '14');
	test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
		var output = String(rows).replace(/^ *---\n[\s\S]*?^ *\.\.\.\n/gm, '');
		tt.same(output.split('\n'), expected.concat(''));
		tt.end();
	}));
	addTests(test);
}

/** @param {import('../lib/test')} t */
function passes(t) {
	t.pass('passes');
	t.end();
}

/** @param {ReturnType<typeof tape.createHarness>} test */
function nested(test) {
	test('outer', function (t) {
		t.comment('a comment');
		t.pass('before');
		t.test('inner', function (st) {
			st.test('innermost', passes);
			st.end();
		});
		t.test('second', passes);
		t.end();
	});
	test('last', passes);
}

var nested13 = [
	'TAP version 13',
	'# outer',
	'# a comment',
	'ok 1 before',
	'# inner',
	'# innermost',
	'ok 2 passes',
	'# second',
	'ok 3 passes',
	'# last',
	'ok 4 passes',
	'',
	'1..4',
	'# tests 4',
	'# pass  4',
	'',
	'# ok'
];

tap.test('NODE_TAPE_TAP_VERSION: defaults to 13', function (tt) {
	tt.test('unset', function (st) {
		var test = createHarness(undefined);
		test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
			st.same(String(rows).split('\n'), nested13.concat(''));
			st.end();
		}));
		nested(test);
	});

	tt.test('empty', function (st) {
		var test = createHarness('');
		test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
			st.same(String(rows).split('\n'), nested13.concat(''));
			st.end();
		}));
		nested(test);
	});

	tt.end();
});

tap.test('NODE_TAPE_TAP_VERSION: 13', function (tt) {
	check(tt, nested, nested13, '13');
});

tap.test('NODE_TAPE_TAP_VERSION: unsupported versions throw', function (tt) {
	['12', '15', '14.0', 'v14', '0', 'true'].forEach(function (version) {
		/** @type {unknown} */
		var error;
		try {
			createHarness(version);
		} catch (e) {
			error = e;
		}
		tt.same(String(error), 'RangeError: `NODE_TAPE_TAP_VERSION` must be `13` or `14`; got `' + version + '`');
	});

	common.runProgram('tap_version', 'unsupported.js', function (r) {
		tt.same(r.stdout, '');
		tt.notEqual(r.exitCode, 0);
		tt.end();
	});
});

/** @type {(args: string[], version: string | undefined, cb: (code: unknown, lines: string[], stderr: string) => void) => void} */
function runBin(args, version, cb) {
	var env = assign({}, process.env);
	delete env.NODE_TAPE_TAP_VERSION;
	if (typeof version === 'string') {
		env.NODE_TAPE_TAP_VERSION = version;
	}
	execFile(process.execPath, [path.join(__dirname, '../bin/tape')].concat(args, 'simple.js'), { cwd: path.join(__dirname, 'tap_version'), env: env }, function (err, stdout, stderr) {
		cb(
			err ? err.code : 0,
			String(stdout).split('\n').slice(0, 3),
			common.stripDeprecations(String(stderr))
		);
	});
}

var simple13 = ['TAP version 13', '# simple', 'ok 1 passes'];
var simple14 = ['TAP version 14', '# Subtest: simple', '    ok 1 - passes'];

tap.test('--tap-version: takes precedence over NODE_TAPE_TAP_VERSION', function (tt) {
	/** @type {{ args: string[], env?: string, expected: string[] }[]} */
	var cases = [
		{ args: [], expected: simple13 },
		{ args: ['--tap-version=13'], expected: simple13 },
		{ args: ['--tap-version=14'], expected: simple14 },
		{ args: ['--tap-version', '14'], expected: simple14 },
		{ args: ['--tap-version=13'], env: '14', expected: simple13 },
		{ args: ['--tap-version=14'], env: '12', expected: simple14 }
	];
	tt.plan(cases.length * 3);

	cases.forEach(function (testCase) {
		runBin(testCase.args, testCase.env, function (code, lines, stderr) {
			tt.equal(code, 0);
			tt.same(lines, testCase.expected);
			tt.equal(stderr, '');
		});
	});
});

tap.test('--tap-version: requires a single supported version', function (tt) {
	var invalid = [
		['--tap-version=12'],
		['--tap-version='],
		['--tap-version', '--strict'],
		['--tap-version=13', '--tap-version=14'],
		['--no-tap-version']
	];
	tt.plan(invalid.length * 3);

	invalid.forEach(function (args) {
		runBin(args, undefined, function (code, lines, stderr) {
			tt.equal(code, 2, args.join(' '));
			tt.same(lines, ['']);
			tt.equal(stderr, '`--tap-version` must be `13` or `14`, and can only be passed once\n');
		});
	});
});

tap.test('NODE_TAPE_TAP_VERSION: does not affect object streams', function (tt) {
	var remaining = 2;
	/** @type {unknown[][]} */
	var results = [];
	['13', '14'].forEach(function (version, i) {
		var test = createHarness(version);
		/** @type {unknown[]} */
		var rows = results[i] = []; // eslint-disable-line no-multi-assign
		test.createStream({ objectMode: true }).on('data', function (row) {
			rows.push(row);
		}).on('end', function () {
			remaining -= 1;
			if (remaining === 0) {
				tt.equal(results[0].length, 15);
				tt.same(results[0], results[1]);
				tt.end();
			}
		});
		nested(test);
	});
});

tap.test('TAP 14: each test is indented, numbered, and planned separately', function (tt) {
	check(tt, nested, [
		'TAP version 14',
		'# Subtest: outer',
		'    # a comment',
		'    ok 1 - before',
		'    # Subtest: inner',
		'        # Subtest: innermost',
		'            ok 1 - passes',
		'            1..1',
		'        ok 1 - innermost',
		'        1..1',
		'    ok 2 - inner',
		'    # Subtest: second',
		'        ok 1 - passes',
		'        1..1',
		'    ok 3 - second',
		'    1..3',
		'ok 1 - outer',
		'# Subtest: last',
		'    ok 1 - passes',
		'    1..1',
		'ok 2 - last',
		'',
		'1..2',
		'# tests 4',
		'# pass  4',
		'',
		'# ok'
	]);
});

tap.test('TAP 14: diagnostics are indented with their assertion', function (tt) {
	var test = createHarness('14');
	test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
		var output = String(rows);
		var indented = output.slice(output.indexOf('        not ok 1 - values'), output.indexOf('        1..1'));
		tt.same(indented.split('\n').filter(function (line) {
			return line && line.slice(0, 8) !== '        ';
		}), []);
		tt.same(common.getDiag(indented.replace(/^ {8}/gm, '')), {
			operator: 'equal',
			expected: '\'one\\ntwo: 2\'',
			actual: '\'three\''
		});
		tt.end();
	}));
	test('outer', function (t) {
		t.test('inner', function (st) {
			st.equal('three', 'one\ntwo: 2', 'values');
			st.end();
		});
		t.end();
	});
});

tap.test('TAP 14: failures, todos, and skips', function (tt) {
	check(tt, function (test) {
		test('fails', function (t) {
			t.test('inner', function (st) {
				st.fail('oops');
				st.end();
			});
			t.end();
		});
		test('todo', { todo: 'some day' }, function (t) {
			t.fail('oops');
			t.end();
		});
		test('todo that passes', { todo: true }, passes);
		test('todo with a failure that is not a todo', { todo: true }, function (t) {
			t.test('inner', function (st) {
				st.fail('oops');
				st.end();
			});
			t.end();
		});
		test('todo assertion', function (t) {
			t.fail('oops', { todo: true });
			t.skip('nope');
			t.end();
		});
		test('skip', { skip: 'some reason' }, passes);
		test.skip('skip without a reason', passes);
		test('empty', function (t) { t.end(); });
	}, [
		'TAP version 14',
		'# Subtest: fails',
		'    # Subtest: inner',
		'        not ok 1 - oops',
		'        1..1',
		'    not ok 1 - inner',
		'    1..1',
		'not ok 1 - fails',
		'# Subtest: todo',
		'    not ok 1 - oops # TODO some day',
		'    1..1',
		'not ok 2 - todo # TODO some day',
		'# Subtest: todo that passes',
		'    ok 1 - passes # TODO',
		'    1..1',
		'ok 3 - todo that passes # TODO',
		'# Subtest: todo with a failure that is not a todo',
		'    # Subtest: inner',
		'        not ok 1 - oops',
		'        1..1',
		'    not ok 1 - inner',
		'    1..1',
		'not ok 4 - todo with a failure that is not a todo',
		'# Subtest: todo assertion',
		'    not ok 1 - oops # TODO',
		'    ok 2 - nope # SKIP',
		'    1..2',
		'ok 5 - todo assertion',
		'ok 6 - skip # SKIP some reason',
		'ok 7 - skip without a reason # SKIP',
		'# Subtest: empty',
		'    1..0',
		'ok 8 - empty',
		'',
		'1..8',
		'# tests 6',
		'# pass  4',
		'# skip  1',
		'# todo  3',
		'# fail  2'
	]);
});

tap.test('TAP 14: names and reasons are escaped', function (tt) {
	check(tt, function (test) {
		test(' a # b \\ c\nd ', function (t) {
			t.pass('e # SKIP f');
			t.end();
		});
		test('  ', passes);
		test('g', { skip: 'h # i' });
	}, [
		'TAP version 14',
		'# Subtest: a \\# b \\\\ c d',
		'    ok 1 - e \\# SKIP f',
		'    1..1',
		'ok 1 - a \\# b \\\\ c d',
		'# Subtest',
		'    ok 1 - passes',
		'    1..1',
		'ok 2',
		'ok 3 - g # SKIP h \\# i',
		'',
		'1..3',
		'# tests 2',
		'# pass  2',
		'',
		'# ok'
	]);
});

tap.test('TAP 14: an unmet plan fails its own test', function (tt) {
	check(tt, function (test) {
		test('outer', function (t) {
			t.test('planned', function (st) {
				st.plan(2);
				st.pass('only one');
				// ends asynchronously, so its parent starts the next subtest right from the `end` event
				setTimeout(function () { st.end(); }, 1);
			});
			t.test('next', passes);
			t.end();
		});
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: planned',
		'        ok 1 - only one',
		'        not ok 2 - plan != count',
		'        1..2',
		'    not ok 1 - planned',
		'    # Subtest: next',
		'        ok 1 - passes',
		'        1..1',
		'    ok 2 - next',
		'    1..2',
		'not ok 1 - outer',
		'',
		'1..1',
		'# tests 3',
		'# pass  2',
		'# fail  1'
	]);
});

tap.test('TAP 14: a synchronous timeout fails its own test', function (tt) {
	check(tt, function (test) {
		test('slow', { timeout: 5, ignoreSyncTimeout: false }, function (t) {
			var start = Date.now();
			while (Date.now() - start < 20) { /* block the event loop */ }
			t.end();
		});
	}, [
		'TAP version 14',
		'# Subtest: slow',
		'    not ok 1 - slow timed out after 5ms',
		'    1..1',
		'not ok 1 - slow',
		'',
		'1..1',
		'# tests 1',
		'# pass  0',
		'# fail  1'
	]);
});

tap.test('TAP 14: results of a parent wait for its running subtest', function (tt) {
	check(tt, function (test) {
		test('outer', function (t) {
			t.test('inner', function (st) {
				t.pass('from the parent');
				t.comment('also from the parent');
				st.pass('from the subtest');
				st.end();
			});
		});
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: inner',
		'        ok 1 - from the subtest',
		'        1..1',
		'    ok 1 - inner',
		'    ok 2 - from the parent',
		'    # also from the parent',
		'    1..2',
		'ok 1 - outer',
		'',
		'1..1',
		'# tests 2',
		'# pass  2',
		'',
		'# ok'
	]);
});

tap.test('TAP 14: late results go to the closest open test', function (tt) {
	check(tt, function (test) {
		test('outer', function (t) {
			t.test('inner', function (st) {
				st.end();
				st.pass('too late');
			});
			t.test('ends its parent', function (st) {
				st.test('in an ended parent', passes);
				st.pass('fine');
				t.end();
				st.end();
			});
		});
		test('last', passes);
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: inner',
		'        1..0',
		'    ok 1 - inner',
		'    not ok 2 - .end() already called: too late',
		'    # Subtest: ends its parent',
		'        ok 1 - fine',
		'        # Subtest: in an ended parent',
		'            ok 1 - passes',
		'            1..1',
		'        ok 2 - in an ended parent',
		'        1..2',
		'    ok 3 - ends its parent',
		'    1..3',
		'not ok 1 - outer',
		'# Subtest: last',
		'    ok 1 - passes',
		'    1..1',
		'ok 2 - last',
		'',
		'1..2',
		'# tests 4',
		'# pass  3',
		'# fail  1'
	]);
});

tap.test('TAP 14: a test that times out interrupts its running subtest', function (tt) {
	check(tt, function (test) {
		test('outer', function (t) {
			t.test('stuck', function (st) {
				st.pass('started');
				t.timeoutAfter(20);
			});
			t.test('next', passes);
		});
		test('last', passes);
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: stuck',
		'        ok 1 - started',
		'        1..1',
		'    not ok 1 - stuck',
		'    not ok 2 - outer timed out after 20ms',
		'    # Subtest: next',
		'        ok 1 - passes',
		'        1..1',
		'    ok 3 - next',
		'    1..3',
		'not ok 1 - outer',
		'# Subtest: last',
		'    ok 1 - passes',
		'    1..1',
		'ok 2 - last',
		'',
		'1..2',
		'# tests 4',
		'# pass  3',
		'# fail  1'
	]);
});

tap.test('TAP 14: subtests interrupted by the timeout of a todo test are todos too', function (tt) {
	check(tt, function (test) {
		test('outer', { todo: true }, function (t) {
			t.test('stuck', function (st) {
				st.pass('started');
				t.timeoutAfter(10);
			});
		});
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: stuck',
		'        ok 1 - started',
		'        1..1',
		'    not ok 1 - stuck # TODO',
		'    not ok 2 - outer timed out after 10ms # TODO',
		'    1..2',
		'not ok 1 - outer # TODO',
		'',
		'1..1',
		'# tests 2',
		'# pass  2',
		'# todo  1',
		'',
		'# ok'
	]);
});

tap.test('TAP 14: when the process exits early, every open test is ended', function (tt) {
	common.runProgram('tap_version', 'unending.js', function (r) {
		tt.same(r.stdout.replace(/^ *---\n[\s\S]*?^ *\.\.\.\n/gm, '').split('\n'), [
			'TAP version 14',
			'# Subtest: outer',
			'    # Subtest: inner',
			'        ok 1 - started',
			'        1..1',
			'    not ok 1 - inner',
			'    not ok 2 - test exited without ending: outer',
			'    1..2',
			'not ok 1 - outer',
			'not ok 2 - test exited without ending: never started',
			'',
			'1..2',
			'# tests 3',
			'# pass  1',
			'# fail  2',
			'',
			''
		]);
		tt.equal(r.exitCode, 1);
		tt.end();
	});
});

// node 0.8 does not emit `exit` after an uncaught exception
tap.test('TAP 14: when the process crashes, every open test fails, and nothing is lost', { skip: (/^v0\.[0-8]\./).test(process.version) }, function (tt) {
	common.runProgram('tap_version', 'crash.js', function (r) {
		tt.same(r.stdout.replace(/^ *---\n[\s\S]*?^ *\.\.\.\n/gm, '').split('\n'), [
			'TAP version 14',
			'# Subtest: outer',
			'    # Subtest: inner',
			'        ok 1 - started',
			'        1..1',
			'    not ok 1 - inner',
			'    not ok 2 - from the parent',
			'    1..2',
			'not ok 1 - outer',
			''
		]);
		tt.notEqual(r.exitCode, 0);
		tt.end();
	});
});

tap.test('TAP 14: a harness that is closed early can still pass', function (tt) {
	common.runProgram('tap_version', 'closed_early.js', function (r) {
		tt.same(r.stdout.replace(/^ *---\n[\s\S]*?^ *\.\.\.\n/gm, '').split('\n'), [
			'TAP version 14',
			'# Subtest: outer',
			'    not ok 1 - known # TODO',
			'    # Subtest: inner',
			'        ok 1 - started',
			'        1..1',
			'    ok 2 - inner',
			'    1..2',
			'ok 1 - outer',
			'',
			'1..1',
			'# tests 2',
			'# pass  2',
			'# todo  1',
			'',
			'# ok',
			'',
			''
		]);
		tt.equal(r.exitCode, 0);
		tt.end();
	});
});

tap.test('TAP 14: overlapping subtests are printed one at a time', function (tt) {
	check(tt, function (test) {
		/** @type {import('../lib/test')} */
		var b;
		test('outer', function (t) {
			t.test('a', function (st) {
				setTimeout(function () {
					// starts `b`, even though `a` is still running
					t.end();
					st.fail('oops');
					st.end();
				}, 1);
			});
			t.test('b', function (st) {
				b = st;
				st.pass('starts before `a` ends');
			});
		});
		test('last', function (t) {
			b.end();
			t.end();
		});
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: a',
		'        not ok 1 - oops',
		'        1..1',
		'    not ok 1 - a',
		'    # Subtest: b',
		'        ok 1 - starts before `a` ends',
		'        1..1',
		'    ok 2 - b',
		'    1..2',
		'not ok 1 - outer',
		'# Subtest: last',
		'    1..0',
		'ok 2 - last',
		'',
		'1..2',
		'# tests 2',
		'# pass  1',
		'# fail  1'
	]);
});

tap.test('TAP 14: subtests that start after a timeout closed their parent', function (tt) {
	check(tt, function (test) {
		/** @type {import('../lib/test')} */
		var stuck;
		test('outer', function (t) {
			t.test('stuck', function (st) {
				stuck = st;
				t.timeoutAfter(10);
			});
		});
		test('last', function (t) {
			stuck.test('orphan # 1', passes);
			stuck.test('orphan # 2', { skip: true }, passes);
			stuck.end();
			t.end();
		});
	}, [
		'TAP version 14',
		'# Subtest: outer',
		'    # Subtest: stuck',
		'        1..0',
		'    not ok 1 - stuck',
		'    not ok 2 - outer timed out after 10ms',
		'    1..2',
		'not ok 1 - outer',
		'# Subtest: last',
		'    1..0',
		'ok 2 - last',
		'# orphan # 1',
		'ok 3 - passes',
		'# SKIP orphan # 2',
		'',
		'1..3',
		'# tests 2',
		'# pass  1',
		'# fail  1'
	]);
});

tap.test('NODE_TAPE_TAP_VERSION: does not affect the order of object streams, or where an unmet plan is reported', function (tt) {
	/** @type {string[][]} */
	var results = [];
	var versions = ['13', '14'];
	versions.forEach(function (version) {
		var test = createHarness(version);
		/** @type {string[]} */
		var rows = [];
		test.createStream({ objectMode: true }).on('data', function (row) {
			rows.push(row.type + (row.name ? ': ' + row.name : '') + (row.operator === 'fail' ? ' in ' + row.file : ''));
		}).on('end', function () {
			results.push(rows);
			if (results.length < versions.length) { return; }
			var expected = [
				'test: planned',
				'assert: passes',
				'end',
				'assert: plan != count in ' + __filename
			];
			tt.same(results, [expected, expected]);
			tt.end();
		});
		test('planned', function (t) {
			t.plan(2);
			t.pass('passes');
			// each teardown adds a stack frame; any more, and the stack trace is too short to include this file
			t.teardown(function () {});
			t.teardown(function () {});
			t.teardown(function () {});
			t.end();
		});
	});
});
