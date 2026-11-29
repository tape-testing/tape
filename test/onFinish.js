'use strict';

var tap = require('tap');
var tape = require('../');
var execFile = require('child_process').execFile;
var path = require('path');

tap.test('on finish', { timeout: 1000 }, function (tt) {
	tt.plan(1);
	tape.onFinish(function () {
		tt.pass('tape ended');
	});
	tape('dummy test', function (t) {
		t.end();
	});
});

tap.test('explicit harness uses a stream attached after registering the test', function (tt) {
	execFile(process.execPath, [path.join(__dirname, 'onFinish', 'harness.js'), 'custom'], function (err, stdout, stderr) {
		tt.error(err);
		tt.equal(stdout, 'finished\n');
		tt.match(stderr, /^ok 1 ran$/m);
		tt.end();
	});
});

tap.test('on finish with an explicit harness and default output', function (tt) {
	execFile(process.execPath, [path.join(__dirname, 'onFinish', 'harness.js')], function (err, stdout) {
		tt.error(err);
		tt.match(stdout, /^finished$/m);
		tt.match(stdout, /^ok 1 ran$/m);
		tt.match(stdout, /^1\.\.1$/m);
		tt.end();
	});
});
