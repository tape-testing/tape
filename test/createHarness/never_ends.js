'use strict';

var createHarness = require('../../').createHarness;

/** @type {(name: string) => void} */
function neverEnds(name) {
	var harness = createHarness();
	harness(name + ' never ends', function (t) {
		t.pass(name + ' started');
	});
	harness(name + ' second', function (t) {
		t.pass(name + ' second ran');
		t.end();
	});
}

neverEnds('a');
neverEnds('b');
