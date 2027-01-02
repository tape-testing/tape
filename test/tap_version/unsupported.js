'use strict';

process.env.NODE_TAPE_TAP_VERSION = '12';

var test = require('../../');

test('never runs', function (t) {
	t.end();
});
