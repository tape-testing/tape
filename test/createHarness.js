'use strict';

var tap = require('tap');
var tape = require('../');

tap.test('createHarness: is a function with the expected name and length', function (tt) {
	tt.equal(typeof tape.createHarness, 'function');
	tt.equal(tape.createHarness.name, 'createHarness');
	tt.equal(tape.createHarness.length, 1);

	tt.end();
});
