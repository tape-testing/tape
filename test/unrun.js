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
