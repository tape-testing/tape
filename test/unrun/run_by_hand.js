'use strict';

var harness = require('../../').createHarness();

harness('first', function (t) {
	t.pass('first ran');
	t.end();
});

harness.onFinish(function () {
	setTimeout(function () {
		harness('late', function (t) { t.end(); }).run();
	}, 0);
});
