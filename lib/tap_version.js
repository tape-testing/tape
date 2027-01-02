'use strict';

/** @type {typeof import('./tap_version')} */
module.exports = function getTAPVersion() {
	var value = process.env.NODE_TAPE_TAP_VERSION;
	if (!value || value === '13') {
		return 13;
	}
	if (value === '14') {
		return 14;
	}
	throw new RangeError('`NODE_TAPE_TAP_VERSION` must be `13` or `14`; got `' + value + '`');
};
