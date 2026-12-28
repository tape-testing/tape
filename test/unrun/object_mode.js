'use strict';

var tape = require('../../');

tape.createStream({ objectMode: true }).on('data', function (row) {
	console.log(row.type);
});

tape.onFinish(function () {
	setTimeout(function () {
		tape('late', function (t) {
			t.pass('late ran');
			t.end();
		});
	}, 0);
});
