'use strict';

var test = require('../../').createHarness();

test('closed', function (t) {
	t.fail('closed ran');
	t.end();
});
test.close();
