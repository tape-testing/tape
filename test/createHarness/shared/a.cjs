'use strict';

var harness = require('./harness.cjs');

harness('a', function (t) {
	t.pass('a ran');
	t.end();
});
