'use strict';

/** @typedef {{ getActiveResourcesInfo?: () => string[] }} ResourcesProcess */
var $getResources = typeof process === 'undefined'
	? void undefined
	: /** @type {ResourcesProcess} */ (process).getActiveResourcesInfo;

// timers, immediates, sockets, fs requests, etc, that keep the event loop alive, ignoring writes, which tape's own output makes.
// node < 16.14 can not tell us, so there, work scheduled by `beforeExit` listeners is only noticed once it asserts or ends the test
/** @type {typeof import('./pending_work')} */
module.exports = function countPendingWork() {
	if (typeof $getResources !== 'function') {
		return 0;
	}
	var resources = $getResources();
	var count = 0;
	for (var i = 0; i < resources.length; i++) {
		if (resources[i] !== 'WriteWrap' && resources[i] !== 'ShutdownWrap') {
			count += 1;
		}
	}
	return count;
};
