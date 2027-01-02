'use strict';

var reportUnrun = require('./report_unrun');
var filter = require('./filter');

/** @import Results from './results' */

// harnesses that set the exit code, and have not finished exiting yet; the last one to finish exits the process
var managed = 0;
var exitCode = 0;

// explicit harnesses that have tests, but may never start
/** @type {Results[]} */
var unstarted = [];

function reportUnstarted() {
	var failed = false;
	var found = false;
	for (var i = 0; i < unstarted.length; i++) {
		if (!unstarted[i]._isRunning) {
			found = true;
			if (reportUnrun(
				unstarted[i],
				'The harness never started: it was closed, the process exited first, or `tape.run()` was not called after `tape.wait()`.'
			)) {
				failed = true;
			}
		}
	}
	return failed || (found && filter.report());
}

/** @param {number} code */
function exit(code) {
	process.removeAllListeners('exit'); // necessary for node v0.6
	process.exit(code); // eslint-disable-line no-process-exit
}

/** @type {typeof import('./exits').manage} */
function manage(results) {
	managed += 1;
	process.on('exit', /** @param {number | undefined} code */ function (code) {
		if (code) { results._crash(); }
	});
}

/** @type {typeof import('./exits').finish} */
function finish(code) {
	exitCode = exitCode || code;
	managed -= 1;
	if (managed === 0) {
		exit(reportUnstarted() || filter.report() ? 1 : exitCode);
	}
}

/** @type {typeof import('./exits').watch} */
function watch(results) {
	if (unstarted.length === 0) {
		process.on('exit', /** @param {number | undefined} code */ function (code) {
			// a managed harness that has yet to finish does this check itself. otherwise, only interfere when there is
			// something to report, since these harnesses may turn out to have the caller's own stream
			if (!code && managed === 0 && reportUnstarted()) {
				exit(1);
			}
		});
	}
	unstarted[unstarted.length] = results;
}

module.exports = {
	manage: manage,
	finish: finish,
	watch: watch
};
