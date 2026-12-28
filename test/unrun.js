'use strict';

var tap = require('tap');
var execFile = require('child_process').execFile;
var path = require('path');

/** @type {(args: string[], cb: (code: unknown, stdout: string, stderr: string) => void) => void} */
function run(args, cb) {
	execFile(process.execPath, args, { cwd: path.join(__dirname, 'unrun') }, function (err, stdout, stderr) {
		cb(err ? err.code : 0, String(stdout), String(stderr));
	});
}

tap.test('a test added after an objectMode stream ended fails the process', function (tt) {
	run(['object_mode.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.equal(stdout, '');
		tt.match(stderr, /^test never ran: late$/m);

		tt.end();
	});
});

tap.test('a test added after an explicit harness finished fails the process', function (tt) {
	run(['explicit.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.match(stdout, /^1\.\.1$/m);
		tt.match(stderr, /^test never ran: late$/m);

		tt.end();
	});
});

tap.test('skipped and todo tests that never ran do not fail the process', function (tt) {
	run(['skip_and_todo.js'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.match(stdout, /^1\.\.1$/m);
		tt.equal(stderr.indexOf('late skip'), -1);
		tt.match(stderr, /^test never ran: late todo$/m);

		tt.end();
	});
});

tap.test('tests that never ran because of `.only` are not reported', function (tt) {
	run(['only.js'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.match(stdout, /^1\.\.1$/m);
		tt.equal(stderr, '');

		tt.end();
	});
});

tap.test('a late test is reported once, in the TAP output, when that has not ended', function (tt) {
	run(['text.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.match(stdout, /^not ok 2 test exited without ending: late$/m);
		tt.equal(stderr, '');

		tt.end();
	});
});

tap.test('replacing `console.error` does not hide which test never ran', function (tt) {
	run(['explicit.js', 'replace-console'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.match(stdout, /^1\.\.1$/m);
		tt.match(stderr, /^test never ran: late$/m);

		tt.end();
	});
});

tap.test('a late test that was run by hand is not reported', function (tt) {
	run(['run_by_hand.js'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.match(stdout, /^1\.\.1$/m);
		tt.equal(stderr, '');

		tt.end();
	});
});

tap.test('an explicit harness that never starts, since `tape.run()` is not called, fails the process', function (tt) {
	tt.plan(6);

	run(['wait_without_run.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.equal(stdout, '');
		tt.match(stderr, /^test never ran: unstarted$/m);
	});

	run(['wait_without_run.js', 'no-exit'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.equal(stdout, '');
		tt.equal(stderr, '');
	});
});

tap.test('an explicit harness that never starts, since the process exits first, fails the process', function (tt) {
	run(['process_exit.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.equal(stdout, '');
		tt.match(stderr, /^test never ran: unstarted$/m);

		tt.end();
	});
});

tap.test('an explicit harness that never starts is reported once, alongside the main harness', function (tt) {
	tt.plan(6);

	run(['closed_with_main.js'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.match(stdout, /^ok 1 main ran$/m);
		tt.equal(stderr.split('test never ran: unstarted').length, 2);
	});

	run(['closed_with_main.js', 'main-first'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.match(stdout, /^ok 1 main ran$/m);
		tt.equal(stderr.split('test never ran: unstarted').length, 2);
	});
});

tap.test('an explicit harness with its own stream does not stop other `exit` listeners', function (tt) {
	run(['own_stream.js'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.match(stdout, /^ok 1 own stream ran$/m);
		tt.match(stdout, /^exit listener ran$/m);
		tt.equal(stderr, '');

		tt.end();
	});
});

/** @type {(name: string, parent?: string) => string} */
function neverRan(name, parent) {
	return 'subtest never ran, since its parent had already ended (' + (parent || 'parent') + '): ' + name;
}

/** @type {(stdout: string) => string[] | null} */
function results(stdout) {
	return stdout.match(/^(?:not )?ok \d.*$/gm);
}

tap.test('a subtest that never ran, since its parent had already ended, fails the process', function (tt) {
	tt.plan(12);

	run(['subtests.js', 'ended'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.same(results(stdout), ['ok 1 early', 'not ok 2 ' + neverRan('late')]);
		tt.equal(stderr, '');
	});

	run(['subtests.js', 'implicit'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.same(results(stdout), ['ok 1 early', 'not ok 2 ' + neverRan('late')]);
		tt.equal(stderr, '');
	});

	run(['subtests.js', 'nested'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.same(results(stdout), ['ok 1 early', 'not ok 2 ' + neverRan('late')]);
		tt.equal(stderr, '');
	});

	run(['subtests.js', 'plan'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.same(results(stdout), ['ok 1 early', 'not ok 2 ' + neverRan('late'), 'not ok 3 ' + neverRan('later')]);
		tt.equal(stderr, '');
	});
});

tap.test('a subtest that never ran is reported on stderr, when the output has already ended', function (tt) {
	run(['subtests.js', 'explicit'], function (code, stdout, stderr) {
		tt.equal(code, 1);
		tt.same(results(stdout), ['ok 1 early']);
		tt.equal(stderr, neverRan('late') + '\n');

		tt.end();
	});
});

tap.test('a late subtest that a later `.end()` call runs is not reported', function (tt) {
	run(['subtests.js', 'run-by-end'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.same(results(stdout), ['ok 1 early', 'ok 2 late']);
		tt.equal(stderr, '');

		tt.end();
	});
});

tap.test('a late subtest that never ran does not fail the process, when it is skipped or todo', function (tt) {
	run(['subtests.js', 'skip-and-todo'], function (code, stdout, stderr) {
		tt.equal(code, 0);
		tt.same(results(stdout), ['ok 1 early', 'not ok 2 ' + neverRan('unfinished') + ' # TODO']);
		tt.equal(stderr, '');

		tt.end();
	});
});
