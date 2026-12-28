'use strict';

var tape = require('../../');
var harness = tape.createHarness({ exit: process.argv[2] !== 'no-exit' });

tape.wait();

harness('unstarted', function (t) {
	t.pass('unstarted ran');
	t.end();
});
