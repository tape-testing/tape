'use strict';

// a longer delay overflows, which makes `setTimeout` fire right away
var maxTimeout = Math.pow(2, 31) - 1;

/** @type {typeof import('./default_timeout')} */
module.exports = function getDefaultTimeout() {
	var value = process.env.NODE_TAPE_TIMEOUT;
	if (!value) {
		return 0;
	}
	var ms = Number(value);
	if (!(ms >= 0 && ms <= maxTimeout)) {
		throw new RangeError('`NODE_TAPE_TIMEOUT` must be a number of milliseconds, from 0 to ' + maxTimeout + '; got `' + value + '`');
	}
	return ms;
};
