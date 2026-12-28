'use strict';

var tap = require('tap');
var execFile = require('child_process').execFile;
var path = require('path');
var assign = require('object.assign');

var stripDeprecations = require('./common').stripDeprecations;

var bin = path.join(__dirname, '../bin/tape');

/** @type {(args: string[], filter: string | undefined, cb: (code: unknown, lines: string[], stderr: string) => void) => void} */
function run(args, filter, cb) {
	var env = assign({}, process.env);
	delete env.NODE_TAPE_FILTER;
	if (typeof filter === 'string') {
		env.NODE_TAPE_FILTER = filter;
	}
	execFile(process.execPath, args, { cwd: path.join(__dirname, 'filter'), env: env }, function (err, stdout, stderr) {
		cb(
			err ? err.code : 0,
			String(stdout).match(/^(?:(?:not )?ok \d|# (?!tests|pass|fail|skip|ok)).*$/gm) || [],
			stripDeprecations(String(stderr))
		);
	});
}

var smoke = [
	'# one @smoke',
	'ok 1 one ran',
	'# child',
	'ok 2 child ran',
	'# SKIP two',
	'# SKIP three @skipped'
];

tap.test('--filter: skips top-level tests that do not match', function (tt) {
	run([bin, '--filter=@smoke', 'a.js'], undefined, function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.same(lines, smoke);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('--filter: overrides NODE_TAPE_FILTER', function (tt) {
	run([bin, '--filter', '@smoke', 'a.js'], 'two', function (code, lines) {
		tt.equal(code, 0);
		tt.same(lines, smoke);
		tt.end();
	});
});

tap.test('NODE_TAPE_FILTER: works without the binary', function (tt) {
	run(['a.js'], '@smoke', function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.same(lines, smoke);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('NODE_TAPE_FILTER: when empty, runs everything', function (tt) {
	run(['a.js'], '', function (code, lines) {
		tt.equal(code, 1);
		tt.notEqual(lines.indexOf('not ok 3 two ran'), -1);
		tt.end();
	});
});

tap.test('filter: is case-sensitive, and fails when nothing matches', function (tt) {
	run([bin, '--filter=@SMOKE', 'a.js', 'b.js'], undefined, function (code, lines, stderr) {
		tt.equal(code, 1);
		tt.same(lines.sort(), [
			'# SKIP four @explicit',
			'# SKIP one @smoke',
			'# SKIP three @skipped',
			'# SKIP two'
		]);
		tt.equal(stderr, 'no tests ran that match the filter: @SMOKE\n');
		tt.end();
	});
});

tap.test('filter: a match in any harness is enough', function (tt) {
	run([bin, '--filter=@explicit', 'a.js', 'b.js'], undefined, function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.notEqual(lines.indexOf('ok 1 four ran'), -1);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('filter: a match that is already skipped stays skipped, and is not a failure', function (tt) {
	run(['a.js'], '@skipped', function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.same(lines, ['# SKIP one @smoke', '# SKIP two', '# SKIP three @skipped']);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('filter: an `.only` test must match too', function (tt) {
	run(['only.js'], '@smoke', function (code, lines, stderr) {
		tt.equal(code, 1);
		tt.same(lines, ['# SKIP two']);
		tt.equal(stderr, 'no tests ran that match the filter: @smoke\n');
		tt.end();
	});
});

tap.test('filter: fails when nothing matches, and the harness never starts', function (tt) {
	run(['closed.js'], 'zzz', function (code, lines, stderr) {
		tt.equal(code, 1);
		tt.same(lines, []);
		tt.equal(stderr, 'no tests ran that match the filter: zzz\n');
		tt.end();
	});
});

tap.test('filter: does not set the exit code for a harness with its own stream', function (tt) {
	run(['own_stream.js'], 'zzz', function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.same(lines, ['# SKIP own stream']);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('filter: no tests at all is not a failure', function (tt) {
	run(['empty.js'], '@smoke', function (code, lines, stderr) {
		tt.equal(code, 0);
		tt.same(lines, []);
		tt.equal(stderr, '');
		tt.end();
	});
});

tap.test('--filter: requires a single non-empty value', function (tt) {
	var invalid = [
		['--filter='],
		['--filter', '--strict'],
		['--filter=a', '--filter=b'],
		['--no-filter']
	];
	tt.plan(invalid.length * 3);

	/** @param {string[]} flags */
	function check(flags) {
		run([bin].concat(flags, 'a.js'), undefined, function (code, lines, stderr) {
			tt.equal(code, 2, flags.join(' '));
			tt.same(lines, []);
			tt.equal(stderr, '`--filter` requires a non-empty string, and can only be passed once\n');
		});
	}
	for (var i = 0; i < invalid.length; i++) {
		check(invalid[i]);
	}
});
