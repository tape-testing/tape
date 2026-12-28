'use strict';

var harness = require('../../').createHarness();

harness('unstarted', function (t) {
	t.pass('unstarted ran');
	t.end();
});

process.exit(); // eslint-disable-line no-process-exit
