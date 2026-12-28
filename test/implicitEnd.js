'use strict';

var tape = require('../');
var tap = require('tap');
var concat = require('concat-stream');

/** @typedef {{ same: (a: unknown, b: unknown) => void, end: () => void }} Assert */

/** @type {(tt: Assert, opts: import('../').TestOptions, cb: import('../lib/test').TestCase, expected: string[]) => import('../lib/test')} */
function check(tt, opts, cb, expected) {
	var test = tape.createHarness();

	test.createStream().pipe(concat({ encoding: 'string' }, function (rows) {
		tt.same(String(rows).match(/^(?:(?:not )?ok \d|# (?!tests|pass|fail|ok)).*$/gm), expected);
		tt.end();
	}));

	var first = test('first', opts, cb);

	test('last', function (t) {
		t.pass('last');
		t.end();
	});

	return first;
}

/** @param {import('../lib/test')} t */
function neverEnds(t) {
	t.teardown(function () { t.comment('teardown'); });
	t.test('subtest', function (st) {
		st.pass('subtest');
		st.end();
	});
}

/** @param {import('../lib/test')} t */
function endsLate(t) {
	t.teardown(function () { t.comment('teardown'); });
	t.test('subtest', function (st) {
		// started here, so that it can not fire before a slow machine starts this subtest
		setTimeout(function () {
			t.pass('first');
			t.end();
		}, 50);
		st.pass('subtest');
		st.end();
	});
}

var waited = [
	'# first',
	'# subtest',
	'ok 1 subtest',
	'ok 2 first',
	'# teardown',
	'# last',
	'ok 3 last'
];

var notWaited = [
	'# first',
	'# subtest',
	'ok 1 subtest',
	'# teardown',
	'# last',
	'ok 2 last'
];

tap.test('implicitEnd: by default, a test ends once its subtests do', function (tt) {
	check(tt, {}, neverEnds, notWaited);
});

tap.test('implicitEnd: `undefined` is the default', function (tt) {
	check(tt, { implicitEnd: undefined }, neverEnds, notWaited);
});

tap.test('implicitEnd: `false` waits for `.end()`', function (tt) {
	check(tt, { implicitEnd: false }, endsLate, waited);
});

tap.test('NODE_TAPE_IMPLICIT_END sets the default, and the option overrides it', function (tt) {
	tt.plan(6);
	var assert = {
		/** @type {(a: unknown, b: unknown) => void} */
		same: function (a, b) { tt.same(a, b); },
		end: function () {}
	};

	var original = process.env.NODE_TAPE_IMPLICIT_END;
	// the variable is read when a test is created
	process.env.NODE_TAPE_IMPLICIT_END = 'false';
	check(assert, {}, endsLate, waited);
	check(assert, { implicitEnd: true }, neverEnds, notWaited);
	process.env.NODE_TAPE_IMPLICIT_END = '0';
	check(assert, {}, endsLate, waited);
	process.env.NODE_TAPE_IMPLICIT_END = 'true';
	check(assert, {}, neverEnds, notWaited);
	check(assert, { implicitEnd: false }, endsLate, waited);
	process.env.NODE_TAPE_IMPLICIT_END = '';
	check(assert, {}, neverEnds, notWaited);
	if (typeof original === 'undefined') {
		delete process.env.NODE_TAPE_IMPLICIT_END;
	} else {
		process.env.NODE_TAPE_IMPLICIT_END = original;
	}
});

tap.test('implicitEnd: `false`, and `.end()` is called while a subtest is running', function (tt) {
	check(tt, { implicitEnd: false }, function (t) {
		t.test('slow', function (st) {
			setTimeout(function () {
				st.pass('slow');
				st.end();
			}, 100);
		});
		t.test('next', function (st) {
			st.pass('next');
			st.end();
		});
		setTimeout(function () { t.end(); }, 20);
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

tap.test('implicitEnd: `false`, and a subtest is added after another one ended', function (tt) {
	check(tt, { implicitEnd: false }, function (t) {
		t.test('a', function (st) {
			st.pass('a');
			st.end();
		});
		setTimeout(function () {
			t.test('b', function (st) {
				st.on('end', function () {
					setTimeout(function () { t.end(); }, 10);
				});
				st.pass('b');
				st.end();
			});
		}, 50);
	}, [
		'# first',
		'# a',
		'ok 1 a',
		'# b',
		'ok 2 b',
		'# last',
		'ok 3 last'
	]);
});

tap.test('implicitEnd: `false`, and `.end()` is never called', function (tt) {
	check(tt, { implicitEnd: false }, function (t) {
		t.test('subtest', function (st) {
			t.timeoutAfter(50);
			st.pass('subtest');
			st.end();
		});
	}, [
		'# first',
		'# subtest',
		'ok 1 subtest',
		'not ok 2 first timed out after 50ms',
		'# last',
		'ok 3 last'
	]);
});

tap.test('implicitEnd: `false`, and a subtest never ends', function (tt) {
	check(tt, { implicitEnd: false }, function (t) {
		t.test('never ends', function () { t.timeoutAfter(50); });
		t.end();
	}, [
		'# first',
		'# never ends',
		'not ok 1 first timed out after 50ms',
		'# last',
		'ok 2 last'
	]);
});

tap.test('implicitEnd: `false`, with a plan', function (tt) {
	check(tt, { implicitEnd: false }, function (t) {
		t.plan(2);
		t.pass('planned');
		t.test('subtest', function (st) {
			st.pass('subtest');
			st.end();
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

tap.test('implicitEnd: `false`, on a skipped test', function (tt) {
	check(tt, { implicitEnd: false, skip: true }, endsLate, [
		'# SKIP first',
		'# last',
		'ok 1 last'
	]);
});

tap.test('implicitEnd: `false`, on a skipped test that is given a subtest', function (tt) {
	var first = check(tt, { implicitEnd: false, skip: true }, endsLate, [
		'# SKIP first',
		'# subtest',
		'ok 1 subtest',
		'# last',
		'ok 2 last'
	]);
	first.test('subtest', function (st) {
		st.pass('subtest');
		st.end();
	});
});
