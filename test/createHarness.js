'use strict';

var tap = require('tap');
var tape = require('../');
var execFile = require('child_process').execFile;
var hasDynamicImport = require('has-dynamic-import');
var path = require('path');
var satisfies = require('semver').satisfies;

var noBeforeExit = !satisfies(process.version, '>= 0.11.12', { includePrerelease: true }) && 'node < 0.11.12 has no `beforeExit` event';

/** @type {(args: string[], cb: (code: unknown, stdout: string, stderr: string) => void) => void} */
function run(args, cb) {
	execFile(process.execPath, args, { cwd: path.join(__dirname, 'createHarness') }, function (err, stdout, stderr) {
		cb(err ? err.code : 0, String(stdout), String(stderr));
	});
}

tap.test('createHarness: is a function with the expected name and length', function (tt) {
	tt.equal(typeof tape.createHarness, 'function');
	tt.equal(tape.createHarness.name, 'createHarness');
	tt.equal(tape.createHarness.length, 1);

	tt.end();
});

tap.test('createHarness: a failing test with default output sets the exit code', function (tt) {
	run(['fail.js'], function (code, stdout) {
		tt.equal(code, 1);
		tt.match(stdout, /^not ok 1 failure$/m);
		tt.match(stdout, /^# fail {2}1$/m);

		tt.end();
	});
});

tap.test('createHarness: `exit: false` leaves the exit code alone', function (tt) {
	run(['fail.js', 'no-exit'], function (code, stdout) {
		tt.equal(code, 0);
		tt.match(stdout, /^not ok 1 failure$/m);

		tt.end();
	});
});

tap.test('createHarness: alongside the main harness, a failure in either sets the exit code', function (tt) {
	tt.plan(9);

	run(['main_and_explicit.js'], function (code, stdout) {
		tt.equal(code, 0);
		tt.match(stdout, /^ok 1 main ran$/m);
		tt.match(stdout, /^ok 1 explicit ran$/m);
	});

	run(['main_and_explicit.js', 'explicit'], function (code, stdout) {
		tt.equal(code, 1);
		tt.match(stdout, /^ok 1 main ran$/m);
		tt.match(stdout, /^not ok 1 explicit ran$/m);
	});

	run(['main_and_explicit.js', 'main'], function (code, stdout) {
		tt.equal(code, 1);
		tt.match(stdout, /^not ok 1 main ran$/m);
		tt.match(stdout, /^ok 1 explicit ran$/m);
	});
});

tap.test('createHarness: tests that never end fail, in every harness', function (tt) {
	run(['never_ends.js'], function (code, stdout) {
		tt.equal(code, 1);
		tt.match(stdout, /^not ok \d+ test exited without ending: a never ends$/m);
		tt.match(stdout, /^not ok \d+ test exited without ending: b never ends$/m);

		tt.end();
	});
});

tap.test('createHarness: tests after one that never ends still run', { skip: noBeforeExit }, function (tt) {
	run(['never_ends.js'], function (code, stdout) {
		tt.equal(code, 1);
		tt.match(stdout, /^ok 3 a second ran$/m);
		tt.match(stdout, /^ok 3 b second ran$/m);

		tt.end();
	});
});

tap.test('createHarness: `stream` and `objectMode` options', function (tt) {
	run(['stream.js'], function (code, stdout) {
		tt.equal(code, 0);
		tt.same(
			JSON.parse(stdout).map(/** @param {{ type: string }} row */ function (row) { return row.type; }),
			['test', 'assert', 'end']
		);

		tt.end();
	});
});

tap.test('createHarness: replacing `console.log` after creating the harness does not swallow the output', function (tt) {
	run(['replaced_console.js'], function (code, stdout) {
		tt.equal(code, 0);
		tt.match(stdout, /^ok 1 ran$/m);

		tt.end();
	});
});

tap.test('createHarness: a harness closed on the first tick does not run, and fails the process', function (tt) {
	run(['closed.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.equal(stdout, '');
		tt.match(stderr, /^test never ran: example$/m);

		tt.end();
	});
});

tap.test('createHarness: a stream attached with `process.nextTick` replaces the default output', function (tt) {
	run(['next_tick_stream.js'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.equal(stdout, '');
		tt.match(stderr, /^ok 1 ran$/m);

		tt.end();
	});
});

tap.test('createHarness: default output waits for `tape.run()` after `tape.wait()`', function (tt) {
	run(['wait.js'], function (code, stdout) {
		tt.equal(code, 0);
		tt.equal(stdout.split('\n')[0], 'running');
		tt.match(stdout, /^ok 1 before ran$/m);
		tt.match(stdout, /^ok 2 after ran$/m);

		tt.end();
	});
});

tap.test('createHarness: `bin/tape` runs a harness shared with a slow ES module after every file loads', function (tt) {
	hasDynamicImport().then(function (hasSupport) {
		// top-level await requires node 14.8
		if (!hasSupport || !satisfies(process.version, '>= 14.8', { includePrerelease: true })) {
			tt.pass('does not support dynamic import or top-level await');
			tt.end();
			return;
		}
		run([path.join(__dirname, '..', 'bin', 'tape'), 'shared/a.cjs', 'shared/b.mjs'], function (code, stdout) {
			tt.equal(code, 0);
			tt.match(stdout, /^ok 1 a ran$/m);
			tt.match(stdout, /^ok 2 b ran$/m);

			tt.end();
		});
	});
});
