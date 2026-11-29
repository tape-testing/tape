'use strict';

var harness = require('../../').createHarness();

console.log = function () {};

harness('example', function (t) {
	t.pass('ran');
	t.end();
});
