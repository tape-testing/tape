'use strict';

var test = require('../../');

test('first', function (t) {
	t.test('subtest', function (st) {
		st.pass('subtest');
		st.end();
	});
	return new Promise(function () {});
});
