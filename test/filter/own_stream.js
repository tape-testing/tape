'use strict';

var test = require('../../').createHarness();

test('own stream', function (t) {
	t.fail('own stream ran');
	t.end();
});
test.createStream().pipe(process.stdout);
