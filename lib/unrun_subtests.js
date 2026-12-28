'use strict';

var callBound = require('call-bound');

var warn = require('./warn');

var $indexOf = callBound('Array.prototype.indexOf');
var $splice = callBound('Array.prototype.splice');

/** @type {typeof import('./unrun_subtests').track} */
function track(queued, parent, subtest) {
	var entry = { parent: parent, subtest: subtest };
	queued.push(entry);
	subtest.once('prerun', function () {
		$splice(queued, $indexOf(queued, entry), 1);
	});
}

/** @type {typeof import('./unrun_subtests').report} */
function report(queued, outputEnded) {
	var failed = false;
	// a failure can make a planned parent start its queued subtests, and it is too late for that
	var entries = $splice(queued, 0, queued.length);
	for (var i = 0; i < entries.length; i++) {
		entries[i].parent._progeny = [];
	}
	for (var j = 0; j < entries.length; j++) {
		var parent = entries[j].parent;
		var subtest = entries[j].subtest;
		// a parent that never ended already fails
		if (parent.ended && !subtest._skip) {
			var message = 'subtest never ran, since its parent had already ended (' + parent.name + '): ' + subtest.name;
			var todo = subtest._todo || parent._todo;
			if (outputEnded) {
				warn(message);
			} else {
				// its plan was already checked when it ended
				parent._planError = true;
				parent.fail(message, { exiting: true, todo: todo });
			}
			if (!todo) { failed = true; }
		}
	}
	return failed;
}

module.exports = {
	track: track,
	report: report
};
