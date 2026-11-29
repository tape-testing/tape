'use strict';

var tape = require('../../');
var harness = tape.createHarness();

/** @type {(harness: import('../../').Harness | typeof tape, name: string) => void} */
function register(testHarness, name) {
	testHarness(name, function (t) {
		t.equal(name, process.argv[2] === name ? 'failure' : name, name + ' ran');
		t.end();
	});
}

register(harness, 'explicit');
register(tape, 'main');
