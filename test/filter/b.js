'use strict';

var test = require('../../').createHarness();

test('four @explicit', function (t) {
	t.pass('four ran');
	t.end();
});
