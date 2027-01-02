'use strict';

process.env.NODE_TAPE_TAP_VERSION = '14';

var test = require('../../');

test('outer', function (t) {
	t.fail('known', { todo: true });
	t.test('inner', function (st) {
		st.pass('started');
		test.getHarness().close();
		st.end();
	});
});
