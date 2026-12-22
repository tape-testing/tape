'use strict';

var test = require('../../');

test('closes the harness itself', function (t) {
	t.pass('ran');
	t.end();
});

test.onFinish(function () {
	test.getHarness().close();
});
