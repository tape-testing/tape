'use strict';

process.env.NODE_TAPE_TAP_VERSION = '14';

var test = require('../../');

test('outer', function (t) {
	t.test('inner', function (st) {
		st.pass('started');
		process.exit(); // eslint-disable-line no-process-exit
	});
});

test('never started', function (t) {
	t.end();
});
