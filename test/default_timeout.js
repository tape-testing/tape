'use strict';

var tape = require('../');
var tap = require('tap');
var concat = require('concat-stream');

/**
 * the environment variable is read when a test is created
 *
 * @type {(value: string | undefined, fn: () => void) => void}
 */
function withEnv(value, fn) {
	var original = process.env.NODE_TAPE_TIMEOUT;
	if (typeof value === 'undefined') {
		delete process.env.NODE_TAPE_TIMEOUT;
	} else {
		process.env.NODE_TAPE_TIMEOUT = value;
	}
	try {
		fn();
	} finally {
		if (typeof original === 'undefined') {
			delete process.env.NODE_TAPE_TIMEOUT;
		} else {
			process.env.NODE_TAPE_TIMEOUT = original;
		}
	}
}

/** @type {(tt: { same: (a: unknown, b: unknown) => void, end: () => void }, value: string | undefined, opts: import('../').TestOptions, cb: import('../lib/test').TestCase, expected: string[], beforeRun?: (first: import('../lib/test')) => void) => void} */
function check(tt, value, opts, cb, expected, beforeRun) {
	withEnv(value, function () {
		var test = tape.createHarness();

		test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
			tt.same(String(rows).match(/^(?:not )?ok \d.*$/gm), expected);
			tt.end();
		}));

		var first = test('first', opts, cb);
		if (beforeRun) { beforeRun(first); }

		test('last', { timeout: 0 }, function (t) {
			t.pass('last');
			t.end();
		});
	});
}

/** @param {import('../lib/test')} t */
function neverEnds(t) {
	t.pass('started');
}

/** @param {import('../lib/test')} t */
function slow(t) {
	setTimeout(function () {
		t.pass('slow');
		t.end();
	}, 150);
}

var passes = ['ok 1 slow', 'ok 2 last'];

tap.test('NODE_TAPE_TIMEOUT: a test that does not end in time fails', function (tt) {
	check(tt, '50', {}, neverEnds, [
		'ok 1 started',
		'not ok 2 first timed out after 50ms',
		'ok 3 last'
	]);
});

tap.test('NODE_TAPE_TIMEOUT: unset, there is no timeout', function (tt) {
	check(tt, undefined, {}, slow, passes);
});

tap.test('NODE_TAPE_TIMEOUT: when empty, there is no timeout', function (tt) {
	check(tt, '', {}, slow, passes);
});

tap.test('NODE_TAPE_TIMEOUT: when `0`, there is no timeout', function (tt) {
	check(tt, '0', {}, slow, passes);
});

tap.test('NODE_TAPE_TIMEOUT: the `timeout` option overrides it', function (tt) {
	check(tt, '50', { timeout: 1e4 }, slow, passes);
});

tap.test('NODE_TAPE_TIMEOUT: a `timeout` option of `0` turns it off', function (tt) {
	check(tt, '50', { timeout: 0 }, slow, passes);
});

tap.test('NODE_TAPE_TIMEOUT: `timeoutAfter` replaces it', function (tt) {
	check(tt, '50', {}, function (t) {
		t.timeoutAfter(1e4);
		slow(t);
	}, passes);
});

tap.test('NODE_TAPE_TIMEOUT: a subtest has no default timeout of its own', function (tt) {
	check(tt, '50', { timeout: 0 }, function (t) {
		t.test('subtest', slow);
		t.end();
	}, passes);
});

tap.test('NODE_TAPE_TIMEOUT: the timeout of a test includes its subtests', function (tt) {
	check(tt, '50', {}, function (t) {
		t.test('subtest', neverEnds);
		t.end();
	}, [
		'ok 1 started',
		'not ok 2 first timed out after 50ms',
		'ok 3 last'
	]);
});

tap.test('NODE_TAPE_TIMEOUT: subtests that start after their parent timed out get the default', function (tt) {
	check(tt, '50', {}, function (t) {
		withEnv('50', function () {
			t.test('a', neverEnds);
			t.test('b', neverEnds);
		});
		t.end();
	}, [
		'ok 1 started',
		'not ok 2 first timed out after 50ms',
		'ok 3 started',
		'not ok 4 b timed out after 50ms',
		'ok 5 last'
	]);
});

tap.test('NODE_TAPE_TIMEOUT: `timeoutAfter` replaces it, when called before the test runs', function (tt) {
	check(tt, '50', {}, slow, passes, function (first) {
		first.timeoutAfter(1e4);
	});
});

tap.test('NODE_TAPE_TIMEOUT: an invalid value throws', function (tt) {
	var values = ['5s', '-1', 'NaN', 'Infinity', '2147483648'];
	tt.plan(values.length);

	/** @param {string} value */
	function checkInvalid(value) {
		withEnv(value, function () {
			var message = 'did not throw';
			try {
				tape.createHarness()('invalid', neverEnds);
			} catch (e) {
				message = /** @type {Error} */ (e).message;
			}
			tt.equal(message, '`NODE_TAPE_TIMEOUT` must be a number of milliseconds, from 0 to 2147483647; got `' + value + '`');
		});
	}
	for (var i = 0; i < values.length; i++) {
		checkInvalid(values[i]);
	}
});
