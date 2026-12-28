'use strict';

var harness = require('../../').createHarness();

harness('own stream', function (t) {
	t.pass('own stream ran');
	t.end();
});
harness.createStream().pipe(process.stdout);

process.on('exit', function () {
	console.log('exit listener ran');
});
