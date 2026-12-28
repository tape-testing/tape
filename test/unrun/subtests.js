'use strict';

var tape = require('../../');

/** @type {(t: import('../../lib/test'), name: string, opts?: import('../../').TestOptions) => void} */
function add(t, name, opts) {
	t.test(name, opts || {}, function (st) {
		st.pass(name);
		st.end();
	});
}

/** @param {() => void} fn */
function later(fn) {
	setTimeout(fn, 100);
}

/** @type {{ [name: string]: () => void }} */
var scenarios = {
	ended: function () {
		tape('parent', function (t) {
			add(t, 'early');
			t.end();
			later(function () { add(t, 'late'); });
		});
	},
	explicit: function () {
		tape.createHarness()('parent', function (t) {
			add(t, 'early');
			t.end();
			later(function () { add(t, 'late'); });
		});
	},
	implicit: function () {
		tape('parent', function (t) {
			add(t, 'early');
			later(function () { add(t, 'late'); });
		});
	},
	nested: function () {
		tape('grandparent', function (t) {
			t.test('parent', function (st) {
				add(st, 'early');
				later(function () { add(st, 'late'); });
			});
		});
	},
	plan: function () {
		tape('parent', function (t) {
			t.plan(1);
			add(t, 'early');
			later(function () {
				add(t, 'late');
				add(t, 'later');
			});
		});
	},
	'run-by-end': function () {
		tape('parent', function (t) {
			add(t, 'early');
			later(function () {
				add(t, 'late');
				later(function () { t.end(); });
			});
		});
	},
	'skip-and-todo': function () {
		tape('parent', function (t) {
			add(t, 'early');
			t.end();
			later(function () {
				add(t, 'skipped', { skip: true });
				add(t, 'unfinished', { todo: true });
			});
		});
	}
};

scenarios[process.argv[2]]();
