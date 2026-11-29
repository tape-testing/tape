'use strict';

var harness = require('../../').createHarness();

harness('example', function (t) {
	t.pass('ran');
	t.end();
});

harness.close();
