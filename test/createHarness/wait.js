'use strict';

var tape = require('../../');

tape.wait();

var harness = tape.createHarness();

harness('before', function (t) {
	t.pass('before ran');
	t.end();
});

setTimeout(function () {
	harness('after', function (t) {
		t.pass('after ran');
		t.end();
	});

	console.log('running');
	tape.run();
}, 50);
