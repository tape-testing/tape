'use strict';

var through = require('@ljharb/through');

/** @type {unknown[]} */
var rows = [];
var stream = through(
	function (row) { rows[rows.length] = row; },
	function () { console.log(JSON.stringify(rows)); }
);

var harness = require('../../').createHarness({ objectMode: true, stream: stream });

harness('example', function (t) {
	t.pass('ran');
	t.end();
});
