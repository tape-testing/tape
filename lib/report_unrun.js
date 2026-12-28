'use strict';

var warn = require('./warn');

/** @type {typeof import('./report_unrun')} */
module.exports = function reportUnrun(results, reason) {
	var failed = false;
	var reported = false;
	// the harness removes a test from this queue to run it; one that was run by hand is still there, but has ended
	for (var i = 0; i < results.tests.length; i++) {
		var t = results.tests[i];
		if (!t.ended && !t._skip && (!results._only || t === results._only)) {
			// the output has already ended, so this can not be part of it
			warn('test never ran: ' + t.name);
			reported = true;
			if (!t._todo) { failed = true; }
		}
	}
	if (reported) {
		warn(reason);
	}
	return failed;
};
