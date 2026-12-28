'use strict';

var tape = require('../../');
var harness = tape.createHarness();

function explicit() {
	harness('unstarted', function (t) {
		t.pass('unstarted ran');
		t.end();
	});
	harness.close();
}

function main() {
	tape('main', function (t) {
		t.pass('main ran');
		t.end();
	});
}

if (process.argv[2] === 'main-first') {
	main();
	explicit();
} else {
	explicit();
	main();
}
