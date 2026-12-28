'use strict';

var harness = require('../../').createHarness();

if (process.argv[2] === 'replace-console') {
	console.error = function () {};
}

harness('first', function (t) {
	t.pass('first ran');
	t.end();
});

harness.onFinish(function () {
	setTimeout(function () {
		harness('late', function (t) {
			t.pass('late ran');
			t.end();
		});
	}, 0);
});
