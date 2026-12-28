'use strict';

var tape = require('../../');

tape('first', function (t) {
	t.pass('first ran');
	t.end();
});

tape.onFinish(function () {
	setTimeout(function () {
		tape('late', function (t) { t.end(); });
	}, 0);
});
