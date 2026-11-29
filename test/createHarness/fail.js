'use strict';

var harness = require('../../').createHarness({ exit: process.argv[2] !== 'no-exit' });

harness('fails', function (t) {
	t.fail('failure');
	t.end();
});
