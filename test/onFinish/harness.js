'use strict';

var harness = require('../../').createHarness();

harness.onFinish(function () {
	process.stdout.write('finished\n');
});
harness('example', function (t) {
	t.pass('ran');
	t.end();
});

if (process.argv[2] === 'custom') {
	harness.createStream().pipe(process.stderr);
}
