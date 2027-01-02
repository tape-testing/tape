'use strict';

var callBound = require('call-bound');
var trim = require('string.prototype.trim');

var $replace = callBound('String.prototype.replace');
var $shift = callBound('Array.prototype.shift');

/** @import Test from './test' */
/** @import { Doc, Point } from './subtests' */

/** @param {unknown} str */
function toLine(str) {
	return trim($replace(String(str), /\s+/g, ' '));
}

/** @type {typeof import('./subtests').escape} */
function escape(str) {
	return $replace(toLine(str), /[\\#]/g, '\\$&');
}

/** @type {(t?: Test, parent?: Doc) => Doc} */
function createDoc(t, parent) {
	return {
		test: t,
		parent: parent,
		open: !t,
		ended: false,
		interruptedBy: void undefined,
		count: 0,
		failed: false,
		notOK: false,
		items: []
	};
}

/** @param {Doc} doc */
function isTimedOut(doc) {
	return !!doc.test && doc.test._timedOut;
}

/** @param {Doc} doc */
function isOK(doc) {
	var t = /** @type {Test} */ (doc.test);
	return !doc.failed && !doc.interruptedBy && !(t._todo && doc.notOK);
}

/** @type {(doc: Doc, ancestor: Doc) => boolean} */
function isInside(doc, ancestor) {
	var parent = doc.parent;
	while (parent && parent !== ancestor) {
		parent = parent.parent;
	}
	return !!parent;
}

// in TAP 14, every test is a document of its own, indented inside its parent's, and followed by a test point in its parent's.
// tests can overlap, but documents can not, so whatever happens outside of the innermost one is queued until it ends
/** @type {typeof import('./subtests').create} */
function create(write, encode) {
	var root = createDoc();
	// the document being written, preceded by its ancestors
	var path = [root];
	/** @type {Doc[]} */
	var running = [];

	/** @param {string} str */
	function print(str) {
		var indent = '';
		for (var i = 1; i < path.length; i++) { indent += '    '; }
		write($replace(str, /(^|\n)(?=[^\n])/g, '$1' + indent));
	}

	/** @type {(doc: Doc, point: Point) => void} */
	function printPoint(doc, point) {
		doc.count += 1; // eslint-disable-line no-param-reassign
		print(encode(point, doc.count));
	}

	/** @param {Doc} doc */
	function printEnd(doc) {
		var t = /** @type {Test} */ (doc.test);
		var parent = /** @type {Doc} */ (doc.parent);
		var interruptedBy = doc.interruptedBy && doc.interruptedBy.test;

		print('1..' + doc.count + '\n');
		doc.open = false; // eslint-disable-line no-param-reassign
		path.length -= 1;

		parent.failed = parent.failed || doc.failed;
		printPoint(parent, {
			ok: isOK(doc),
			name: t.name,
			skip: false,
			// harnesses ignore the failure of a TODO, but the process fails if it has a failure that is not one
			todo: !doc.failed && (t._todo || (interruptedBy && interruptedBy._todo))
		});
	}

	function flush() {
		var doc = path[path.length - 1];
		while (doc.items.length > 0 || doc.ended) {
			if (doc.items.length === 0) {
				printEnd(doc);
			} else {
				var item = /** @type {Doc | Point | string} */ ($shift(doc.items));
				if (typeof item === 'string') {
					print('# ' + item + '\n');
				} else if ('items' in item) {
					var name = escape(/** @type {Test} */ (item.test).name);
					// this must match the test point that follows the document
					print('# Subtest' + (name ? ': ' + name : '') + '\n');
					path[path.length] = item;
				} else {
					printPoint(doc, item);
				}
			}
			doc = path[path.length - 1];
		}
	}

	/** @type {(doc: Doc, item: Doc | Point | string) => void} */
	function add(doc, item) {
		doc.items[doc.items.length] = item; // eslint-disable-line no-param-reassign
		flush();
	}

	/** @type {(shouldEnd: (doc: Doc) => boolean, getInterrupter: (doc: Doc) => Doc | undefined) => void} */
	function endRunning(shouldEnd, getInterrupter) {
		var stillRunning = [];
		for (var i = 0; i < running.length; i++) {
			var doc = running[i];
			if (shouldEnd(doc)) {
				doc.interruptedBy = getInterrupter(doc);
				doc.ended = true;
			} else {
				stillRunning[stillRunning.length] = doc;
			}
		}
		running = stillRunning;
	}

	function always() {
		return true;
	}

	// a test that timed out does not wait for its running subtests
	/** @param {Doc} ancestor */
	function interruptInside(ancestor) {
		if (isTimedOut(ancestor)) {
			endRunning(
				function (doc) { return isInside(doc, ancestor); },
				function () { return ancestor; }
			);
			flush();
		}
	}

	/** @type {import('./subtests').Subtests['result']} */
	function result(doc, res) {
		// a result that arrives after its test's document was closed goes to the closest ancestor that is still open
		var target = doc;
		while (!target.open) {
			target = /** @type {Doc} */ (target.parent);
		}
		if (typeof res !== 'string' && !res.ok) {
			target.notOK = true;
			target.failed = target.failed || !res.todo;
		}
		add(target, res);
	}

	return {
		add: function (t, parent) {
			return createDoc(t, parent || root);
		},
		start: function (doc) {
			var t = /** @type {Test} */ (doc.test);
			var parent = /** @type {Doc} */ (doc.parent);
			if (!parent.open) {
				// there is nowhere to nest it
				result(doc, (t._skip ? 'SKIP ' : '') + toLine(t.name));
				return;
			}
			interruptInside(parent);
			if (t._skip) {
				add(parent, { ok: true, name: t.name, skip: t._skip, todo: false });
				return;
			}
			doc.open = true; // eslint-disable-line no-param-reassign
			running[running.length] = doc;
			add(parent, doc);
		},
		result: result,
		end: function (doc) {
			interruptInside(doc);
			endRunning(
				function (other) { return other === doc; },
				function () { return void undefined; }
			);
			flush();
		},
		close: function () {
			endRunning(always, function (doc) {
				var top = doc;
				while (top.parent !== root) {
					top = /** @type {Doc} */ (top.parent);
				}
				// a harness that is closed early can still pass, so only a test that failed as a whole fails its running subtests
				return top === doc || isOK(top) ? void undefined : top;
			});
			flush();
			return root.count;
		},
		crash: function () {
			endRunning(always, function () { return root; });
			flush();
		}
	};
}

module.exports = {
	create: create,
	escape: escape
};
