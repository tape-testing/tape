'use strict';

// captured now, so that a later replacement of `console.error` does not hide why the process failed
var originalConsole = typeof console === 'undefined' ? void undefined : console;
var originalError = originalConsole && originalConsole.error;

/** @param {string} message */
function warn(message) {
	if (originalError) {
		originalError.call(originalConsole, message);
	}
}

/** @type {typeof import('./report_unrun')} */
module.exports = function reportUnrun(results) {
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
		warn('The harness had already finished, or was closed. To add tests asynchronously, call `tape.wait()` first, and `tape.run()` after adding them all.');
	}
	return failed;
};
