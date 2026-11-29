'use strict';

var harness = require('../../').createHarness();

harness('example', function (t) {
	t.pass('ran');
	t.end();
});

process.nextTick(function () {
	harness.createStream().pipe(process.stderr);
});
