'use strict';

process.env.NODE_TAPE_TAP_VERSION = '14';

var test = require('../../');

test('outer', function (t) {
	t.test('inner', function (st) {
		st.pass('started');
		t.fail('from the parent');
		setTimeout(function () {
			throw new Error('crash');
		}, 1);
	});
});
