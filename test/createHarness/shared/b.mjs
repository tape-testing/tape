// top-level await delays loading this file until long after the first one; in a `data:` URL, only node has to parse it
// @ts-expect-error TS can not resolve `data:` URLs
import 'data:text/javascript,await new Promise((resolve) => { setTimeout(resolve, 100); });';

import harness from './harness.cjs';

harness('b', function (t) {
	t.pass('b ran');
	t.end();
});
