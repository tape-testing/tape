'use strict';

// captured now, so that a later replacement of `console.error` does not hide why the process failed
var originalConsole = typeof console === 'undefined' ? void undefined : console;
var originalError = originalConsole && originalConsole.error;

/** @type {typeof import('./warn')} */
module.exports = function warn(message) {
	if (originalError) {
		originalError.call(originalConsole, message);
	}
};
