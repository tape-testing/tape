'use strict';

var harness = require('../../').createHarness();

harness('first', function (t) {
	t.pass('first ran');
	t.end();
});

harness.onFinish(function () {
	setTimeout(function () {
		harness.skip('late skip', function (t) { t.end(); });
		harness('late todo', { todo: true }, function (t) { t.end(); });
	}, 0);
});
