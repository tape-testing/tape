'use strict';

var callBound = require('call-bound');

var warn = require('./warn');

var $indexOf = callBound('String.prototype.indexOf');

// these cover every harness in the process, since each test file may have its own
var matched = false;
/** @type {string | undefined} */
var unmatchedFilter;

/** @type {typeof import('./filter').apply} */
function apply(t) {
	var filter = process.env.NODE_TAPE_FILTER;
	if (!filter) {
		return;
	}
	if ($indexOf(t.name, filter) < 0) {
		t._skip = t._skip || true; // eslint-disable-line no-param-reassign
		unmatchedFilter = filter;
		return;
	}
	// with `.only`, a test that matches may still never get its turn
	t.once('prerun', function () {
		matched = true;
	});
}

/** @type {typeof import('./filter').report} */
function report() {
	if (matched || !unmatchedFilter) {
		return false;
	}
	warn('no tests ran that match the filter: ' + unmatchedFilter);
	return true;
}

module.exports = {
	apply: apply,
	report: report
};
