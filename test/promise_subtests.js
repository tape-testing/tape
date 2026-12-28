'use strict';

var tape = require('../');
var tap = require('tap');
var concat = require('concat-stream');
var forEach = require('for-each');

var common = require('./common');

if (typeof Promise !== 'function') {
	process.exit(0); // eslint-disable-line no-process-exit
}

/** @type {(ms: number) => Promise<void>} */
function delay(ms) {
	return new Promise(function (resolve) {
		setTimeout(function () { resolve(); }, ms);
	});
}

/** @type {(t: import('../lib/test'), name: string, ms?: number) => Promise<void>} */
function subtest(t, name, ms) {
	return new Promise(function (resolve) {
		t.test(name, function (st) {
			st.on('end', function () { resolve(); });
			if (ms) {
				setTimeout(function () {
					st.pass(name);
					st.end();
				}, ms);
			} else {
				st.pass(name);
				st.end();
			}
		});
	});
}

/** @type {(tt: { same: (a: unknown, b: unknown) => void, end: () => void }, cb: import('../lib/test').TestCase, expected: string[]) => void} */
function check(tt, cb, expected) {
	var test = tape.createHarness();

	test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
		/** @type {string[]} */
		var lines = [];
		forEach(String(rows).split('\n'), function (line) {
			if ((/^(?:not ok|ok|# (?!tests|pass|fail|ok))/).test(line)) {
				lines.push(line);
			}
		});
		tt.same(lines, expected);
		tt.end();
	}));

	test('first', cb);

	test('last', function (t) {
		t.pass('last');
		t.end();
	});
}

tap.test('a test that returns a promise does not end before it settles, when it has a subtest', function (tt) {
	check(tt, function (t) {
		t.teardown(function () { t.comment('teardown'); });
		t.test('subtest', function (st) {
			st.pass('subtest');
			st.end();
		});
		return delay(50).then(function () {
			t.notOk(t.ended, 'not ended yet');
		});
	}, [
		'# first',
		'# subtest',
		'ok 1 subtest',
		'ok 2 not ended yet',
		'# teardown',
		'# last',
		'ok 3 last'
	]);
});

tap.test('a late rejection belongs to the test that returned the promise', function (tt) {
	check(tt, function (t) {
		t.test('subtest', function (st) {
			st.pass('subtest');
			st.end();
		});
		return delay(50).then(function () {
			throw new Error('late rejection');
		});
	}, [
		'# first',
		'# subtest',
		'ok 1 subtest',
		'not ok 2 Error: late rejection',
		'# last',
		'ok 3 last'
	]);
});

tap.test('a test can wait for one subtest before it adds the next', function (tt) {
	check(tt, function (t) {
		return subtest(t, 'a').then(function () {
			return subtest(t, 'b', 10);
		}).then(function () {
			return subtest(t, 'c');
		}).then(function () {
			t.pass('after all subtests');
		});
	}, [
		'# first',
		'# a',
		'ok 1 a',
		'# b',
		'ok 2 b',
		'# c',
		'ok 3 c',
		'ok 4 after all subtests',
		'# last',
		'ok 5 last'
	]);
});

tap.test('a promise that settles while a subtest is running does not end the test, nor start the next subtest', function (tt) {
	check(tt, function (t) {
		subtest(t, 'slow', 100);
		subtest(t, 'next');
		return delay(20);
	}, [
		'# first',
		'# slow',
		'ok 1 slow',
		'# next',
		'ok 2 next',
		'# last',
		'ok 3 last'
	]);
});

tap.test('a timeout still ends a test whose promise settled while a subtest was running', function (tt) {
	check(tt, function (t) {
		t.timeoutAfter(100);
		t.teardown(function () { t.comment('teardown'); });
		t.test('never ends', function () {});
		return delay(20);
	}, [
		'# first',
		'# never ends',
		'not ok 1 first timed out after 100ms',
		'# teardown',
		'# last',
		'ok 2 last'
	]);
});

tap.test('a subtest that returns a promise, and has its own subtest, does not end before it settles', function (tt) {
	check(tt, function (t) {
		t.test('parent', function (st) {
			subtest(st, 'child');
			return delay(50).then(function () {
				st.pass('parent');
			});
		});
		t.test('sibling', function (st) {
			st.pass('sibling');
			st.end();
		});
	}, [
		'# first',
		'# parent',
		'# child',
		'ok 1 child',
		'ok 2 parent',
		'# sibling',
		'ok 3 sibling',
		'# last',
		'ok 4 last'
	]);
});

tap.test('a plan still ends a test that returns a promise', function (tt) {
	check(tt, function (t) {
		t.plan(2);
		subtest(t, 'subtest');
		return delay(20).then(function () {
			t.pass('planned');
		});
	}, [
		'# first',
		'ok 1 planned',
		'# subtest',
		'ok 2 subtest',
		'# last',
		'ok 3 last'
	]);
});

tap.test('a promise that never settles fails the test, when it has a subtest', function (tt) {
	common.runProgram('promises', 'never_settles.js', function (r) {
		tt.equal(r.exitCode, 1);
		tt.match(String(r.stdout), /^ok 1 subtest$/m);
		tt.match(String(r.stdout), /^not ok \d+ test exited without ending: first$/m);
		tt.end();
	});
});
