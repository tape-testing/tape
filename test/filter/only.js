'use strict';

var test = require('../../');

test('one @smoke', function (t) {
	t.fail('one ran');
	t.end();
});

test.only('two', function (t) {
	t.pass('two ran');
	t.end();
});
