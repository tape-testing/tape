'use strict';

var test = require('../../');

test('one @smoke', function (t) {
	t.pass('one ran');
	t.test('child', function (st) {
		st.pass('child ran');
		st.end();
	});
	t.end();
});

test('two', function (t) {
	t.fail('two ran');
	t.test('child @smoke', function (st) {
		st.fail('child of two ran');
		st.end();
	});
	t.end();
});

test.skip('three @skipped', function (t) {
	t.fail('three ran');
	t.end();
});
