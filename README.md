# tape <sup>[![Version Badge][npm-version-svg]][package-url]</sup>

[![github actions][actions-image]][actions-url]
[![coverage][codecov-image]][codecov-url]
[![License][license-image]][license-url]
[![Downloads][downloads-image]][downloads-url]

[![npm badge][npm-badge-png]][package-url]

[TAP](https://testanything.org/)-producing test harness for node and browsers

[![github actions][actions-image]][actions-url]
[![coverage][codecov-image]][codecov-url]
[![License][license-image]][license-url]
[![Downloads][downloads-image]][downloads-url]

[![npm badge][npm-badge-png]][package-url]

![tape](https://web.archive.org/web/20170612184731if_/http://substack.net/images/tape_drive.png)

# example

``` js
var test = require('tape');

test('timing test', function (t) {
    t.plan(2);

    t.equal(typeof Date.now, 'function');
    var start = Date.now();

    setTimeout(function () {
        t.equal(Date.now() - start, 100);
    }, 100);
});

test('test using promises', async function (t) {
    const result = await someAsyncThing();
    t.ok(result);
});
```

```
$ node example/timing.js
TAP version 13
# timing test
ok 1 should be strictly equal
not ok 2 should be strictly equal
  ---
    operator: equal
    expected: 100
    actual:   107
  ...

1..2
# tests 2
# pass  1
# fail  1
```

# usage

You always need to `require('tape')` in test files. You can run the tests by usual node means (`require('test-file.js')` or `node test-file.js`).
You can also run tests using the `tape` binary to utilize globbing, on Windows for example:

```sh
$ tape tests/**/*.js
```

`tape`'s arguments are passed to the [`glob`](https://www.npmjs.com/package/glob) module.
If you want `glob` to perform the expansion on a system where the shell performs such expansion, quote the arguments as necessary:

```sh
$ tape 'tests/**/*.js'
$ tape "tests/**/*.js"
```

If you want `tape` to error when no files are found, pass `--strict`:

```sh
$ tape --strict 'tests/**/*.js'
```

## Preloading modules

Additionally, it is possible to make `tape` load one or more modules before running any tests, by using the `-r` or `--require` flag. Here's an example that loads [babel-register](https://babeljs.io/docs/usage/require/) before running any tests, to allow for JIT compilation:

```sh
$ tape -r babel-register tests/**/*.js
```

Depending on the module you're loading, you may be able to parameterize it using environment variables or auxiliary files. Babel, for instance, will load options from [`.babelrc`](https://babeljs.io/docs/usage/babelrc/) at runtime.

The `-r` flag behaves exactly like node's `require`, and uses the same module resolution algorithm. This means that if you need to load local modules, you have to prepend their path with `./` or `../` accordingly.

For example:

```sh
$ tape -r ./my/local/module tests/**/*.js
```

Please note that all modules loaded using the `-r` flag will run *before* any tests, regardless of when they are specified. For example, `tape -r a b -r c` will actually load `a` and `c` *before* loading `b`, since they are flagged as required modules.

# things that go well with tape

`tape` maintains a fairly minimal core. Additional features are usually added by using another module alongside `tape`.

## pretty reporters

The default TAP output is good for machines and humans that are robots.

If you want a more colorful / pretty output there are lots of modules on npm that will output something pretty if you pipe TAP into them:

- [tap-spec](https://github.com/scottcorgan/tap-spec)
- [tap-dot](https://github.com/scottcorgan/tap-dot)
- [faucet](https://github.com/tape-testing/faucet)
- [tap-bail](https://github.com/juliangruber/tap-bail)
- [tap-browser-color](https://github.com/kirbysayshi/tap-browser-color)
- [tap-json](https://github.com/gummesson/tap-json)
- [tap-min](https://github.com/derhuerst/tap-min)
- [tap-nyan](https://github.com/calvinmetcalf/tap-nyan)
- [tap-pessimist](https://www.npmjs.org/package/tap-pessimist)
- [tap-prettify](https://github.com/toolness/tap-prettify)
- [colortape](https://github.com/shuhei/colortape)
- [tap-xunit](https://github.com/aghassemi/tap-xunit)
- [tap-difflet](https://github.com/namuol/tap-difflet)
- [tape-dom](https://github.com/gritzko/tape-dom)
- [tap-diff](https://github.com/axross/tap-diff)
- [tap-notify](https://github.com/axross/tap-notify)
- [tap-summary](https://github.com/zoubin/tap-summary)
- [tap-markdown](https://github.com/Hypercubed/tap-markdown)
- [tap-html](https://github.com/gabrielcsapo/tap-html)
- [tap-react-browser](https://github.com/mcnuttandrew/tap-react-browser)
- [tap-junit](https://github.com/dhershman1/tap-junit)
- [tap-nyc](https://github.com/MegaArman/tap-nyc)
- [tap-spec (emoji patch)](https://github.com/Sceat/tap-spec-emoji)
- [tape-repeater](https://github.com/rgruesbeck/tape-repeater)
- [tabe](https://github.com/Josenzo/tabe)

To use them, try `node test/index.js | tap-spec` or pipe it into one of the modules of your choice!

## uncaught exceptions

By default, uncaught exceptions in your tests will not be intercepted, and will cause `tape` to crash. If you find this behavior undesirable, use [`tape-catch`](https://github.com/michaelrhodes/tape-catch) to report any exceptions as TAP errors.

## other

- CoffeeScript support with https://www.npmjs.com/package/coffeetape
- Transpiling (eg, with babel), to use syntax newer than your version of node supports, with https://www.npmjs.com/package/babel-tape-runner or https://www.npmjs.com/package/buble-tape-runner
- Different test syntax with https://github.com/pguth/flip-tape (warning: mutates String.prototype)
- Electron test runner with https://github.com/tundrax/electron-tap
- Concurrency support with https://github.com/imsnif/mixed-tape
- In-process reporting with https://github.com/DavidAnson/tape-player
- Describe blocks with https://github.com/mattriley/tape-describe

# command-line flags

While running tests, top-level configurations can be passed via the command line to specify desired behavior.

Available configurations are listed below:

## --require

**Alias**: `-r`

This is used to load modules before running tests and is explained extensively in the [preloading modules](#preloading-modules) section.

## --import

This is like `--require`, but loads each module with `import()`, so it works with ES modules. It can be passed more than once, and mixed with `--require`; the modules are loaded in the order the flags are given, before the test files.

```sh
tape --import ./test/setup.mjs 'test/**/*.js'
```

Modules are resolved exactly as they are for `--require`, from the current working directory: a relative path must start with `./` or `../`, and anything else is the name of a package.

`--import` requires a version of node that supports dynamic `import()`.

## --ignore

**Alias**: `-i`

This flag is used when tests from certain folders and/or files are not intended to be run.
The argument is a path to a file that contains the patterns to be ignored.
It defaults to `.gitignore` when passed with no argument.

```sh
tape -i .ignore '**/*.js'
```

An error is thrown if the specified file passed as argument does not exist.

## --ignore-pattern

Same functionality as `--ignore`, but passing the pattern directly instead of an ignore file.
If both `--ignore` and `--ignore-pattern` are given, the `--ignore-pattern` argument is appended to the content of the ignore file.

```sh
tape --ignore-pattern 'integration_tests/**/*.js' '**/*.js'
```

## --no-only
This is particularly useful in a CI environment where an [only test](#testonlyname-opts-cb) is not supposed to go unnoticed.

By passing the `--no-only` flag, any existing [only test](#testonlyname-opts-cb) causes tests to fail.

```sh
tape --no-only **/*.js
```

Alternatively, the environment variable `NODE_TAPE_NO_ONLY_TEST` can be set to `true` to achieve the same behavior; the command-line flag takes precedence.

## --filter

Only run the tests whose name contains the given string; every other test is skipped.

```sh
tape --filter=@smoke 'test/**/*.js'
```

The match is case-sensitive, and only considers the names of top-level tests: a test that matches runs all of its subtests, and one that does not match runs none of them.
Test files are still loaded, so any code outside of a test still runs.

If the filter skips tests, and no test that matches it is reached, the process fails, so that a typo does not go unnoticed.
A matching test that is itself skipped, eg with `test.skip`, counts as a match.

Alternatively, the environment variable `NODE_TAPE_FILTER` can be set to the string, which also works when running a test file directly with `node`; the command-line flag takes precedence.
Any `tape` tests in child processes that your tests spawn, or in other harnesses that they create, are filtered too; for child processes, remove this variable from their environment to avoid that.

## --tap-version

The version of TAP to output: `13`, which is the default, or `14`, which indents subtests; see [TAP version 14](#tap-version-14).

```sh
tape --tap-version=14 'test/**/*.js'
```

Alternatively, the environment variable `NODE_TAPE_TAP_VERSION` can be set to the version, which also works when running a test file directly with `node`; the command-line flag takes precedence.
Any `tape` tests in child processes that your tests spawn use this version too, unless you remove this variable from their environment.

# methods

The assertion methods in `tape` are heavily influenced or copied from the methods in [node-tap](https://github.com/isaacs/node-tap).

```js
var test = require('tape')
```

## test([name], [opts], cb)

Create a new test with an optional `name` string and optional `opts` object.
`cb(t)` fires with the new test object `t` once all preceding tests have finished.
Tests execute serially.

Available `opts` options are:
- opts.skip = true/false. See test.skip.
- opts.timeout = 500. Set a timeout for the test, after which it will fail. See test.timeoutAfter. Set the environment variable `NODE_TAPE_TIMEOUT` to a number of milliseconds to change the default (no timeout) for all top-level tests; a locally-set value, or a call to `t.timeoutAfter()`, will take precedence, and `0` means no timeout. The timeout of a test includes its subtests, so they only get this default if they start after it timed out.
- opts.ignoreSyncTimeout = true/false. Defaults to `true` (unless the `NODE_TAPE_STRICT_TIMEOUT` environment variable is set to a non-empty value). When `false`, a test that blocks the event loop past its timeout is failed once it ends, rather than being allowed to pass. See test.timeoutAfter.
- opts.implicitEnd = true/false. Defaults to `true`. When `true`, a test that has subtests, but has no plan and does not return a Promise, ends once its subtests do, even if it has not called `t.end()` yet. When `false`, it must call `t.end()`, or return a Promise, like any other test. Setting the environment variable `NODE_TAPE_IMPLICIT_END` to `false` or `0` changes the default for all tests; locally-set values will take precedence. Subtests do not inherit this option. See [`t.test()`](#ttestname-opts-cb).
- opts.objectPrintDepth = 5. Configure max depth of expected / actual object printing. Environmental variable `NODE_TAPE_OBJECT_PRINT_DEPTH` can set the desired default depth for all tests; locally-set values will take precedence.
- opts.multilineStrings = true/false. Defaults to `false`. When `true`, newlines in strings in a failure's expected / actual values are printed as line breaks, rather than as `\n`, which makes multiline strings much easier to compare. Setting the environment variable `NODE_TAPE_MULTILINE_STRINGS` to a non-empty value flips the default for all tests; locally-set values will take precedence.
- opts.todo = true/false. Test will be allowed to fail. Its assertions count toward `# pass`, and the summary's `# todo` line counts them.

If you forget to `t.plan()` out how many assertions you are going to run and you don't call `t.end()` explicitly, or return a Promise that eventually settles, your test will hang.
In node v0.11.12 and later, once nothing else is left for the process to do, tape fails that test as "test exited without ending" (or "plan != count") and goes on to run the tests after it; any assertions that test makes later fail, and name it.

If `cb` returns a Promise, it will be implicitly awaited. If that promise rejects, the test will be failed; if it fulfills, the test will end. Explicitly calling `t.end()` while also returning a Promise that fulfills is an error.

## test.skip([name], [opts], cb)

Generate a new test that will be skipped over.

## test.onFinish(fn)

The onFinish hook will get invoked when ALL `tape` tests have finished right before `tape` is about to print the test summary.

`fn` is called with no arguments, and its return value is ignored.

## test.onFailure(fn)

The onFailure hook will get invoked whenever any `tape` tests has failed.

`fn` is called with no arguments, and its return value is ignored.

## t.plan(n)

Declare that `n` assertions should be run. `t.end()` will be called automatically after the `n`th assertion.
If there are any more assertions after the `n`th, or after `t.end()` is called, they will generate errors.

Each subtest created with `t.test()` counts as one assertion toward `n`. The subtest's own assertions count toward the subtest's plan, not toward `t`'s:

```js
test('parent', function (t) {
    t.plan(2); // one assertion, plus one subtest

    t.ok(true);

    t.test('child', function (st) {
        st.plan(2); // the child's assertions count only toward its own plan
        st.ok(true);
        st.ok(true);
    });
});
```

When `t` has a plan, its subtests start once all `n` of its assertions and subtests have been declared.

## t.end(err)

Declare the end of a test explicitly. If `err` is passed in `t.end` will assert that it is falsy.

Do not call `t.end()` if your test callback returns a Promise.

## t.teardown(cb)

Register a callback to run after the individual test has completed. Multiple registered teardown callbacks will run in order. Useful for undoing side effects, closing network connections, etc.

## t.fail(msg)

Generate a failing assertion with a message `msg`.

## t.pass(msg)

Generate a passing assertion with a message `msg`.

## t.timeoutAfter(ms)

Automatically timeout the test after X ms: if the test has not ended within X ms of calling `t.timeoutAfter(X)`, it fails with a `timed out after Xms` assertion and ends. Passing `{ timeout: X }` as a test option does the same thing, starting when the test starts.

Use it for asynchronous tests that might otherwise never end, e.g. if a callback is never called:

```js
test('the server responds', { timeout: 1000 }, function (t) {
    t.plan(1);
    request(server, function (err, res) {
        t.equal(res.statusCode, 200);
    });
});
```

A timeout makes no assertion if the test ends in time, so it does not count toward the test's plan.

When the timeout fires, the test fails and ends, and the next test starts. Work the test had already scheduled keeps running, though: if it later calls `t.end()`, that call is ignored, and any assertions it makes fail with a message naming the timed-out test, rather than counting toward whichever test is running at the time.

JavaScript is single-threaded, so a test that blocks the event loop (for example, with a long synchronous loop) can not be interrupted mid-run. By default (`ignoreSyncTimeout` is `true`) such a test is allowed to run to completion and pass, even if it runs past the timeout. Setting the `ignoreSyncTimeout` option to `false` - or the `NODE_TAPE_STRICT_TIMEOUT` environment variable (when set to a non-empty value), which flips the default for all tests - instead fails the test once it ends, if it took at least X ms. A per-test `ignoreSyncTimeout` value takes precedence over the environment variable.

## t.skip(msg)

Generate an assertion that will be skipped over.

Skipped assertions, including ones made with a `skip` option, count toward `# pass`, and the summary's `# skip` line counts them. Skipped tests (see `test.skip`) make no assertions, so they are not counted.

## t.ok(value, msg)

Assert that `value` is truthy with an optional description of the assertion `msg`.

Aliases: `t.true()`, `t.assert()`

## t.notOk(value, msg)

Assert that `value` is falsy with an optional description of the assertion `msg`.

Aliases: `t.false()`, `t.notok()`

## t.error(err, msg)

Assert that `err` is falsy. If `err` is non-falsy, use its `err.message` as the description message.

Aliases: `t.ifError()`, `t.ifErr()`, `t.iferror()`

## t.equal(actual, expected, msg)

Assert that `Object.is(actual, expected)` with an optional description of the assertion `msg`.

Aliases: `t.equals()`, `t.isEqual()`, `t.strictEqual()`, `t.strictEquals()`, `t.is()`

## t.notEqual(actual, expected, msg)

Assert that `!Object.is(actual, expected)` with an optional description of the assertion `msg`.

Aliases: `t.notEquals()`, `t.isNotEqual()`, `t.doesNotEqual()`, `t.isInequal()`, `t.notStrictEqual()`, `t.notStrictEquals()`, `t.isNot()`, `t.not()`

## t.looseEqual(actual, expected, msg)

Assert that `actual == expected` with an optional description of the assertion `msg`.

Aliases: `t.looseEquals()`

## t.notLooseEqual(actual, expected, msg)

Assert that `actual != expected` with an optional description of the assertion `msg`.

Aliases: `t.notLooseEquals()`

## t.deepEqual(actual, expected, msg)

Assert that `actual` and `expected` have the same structure and nested values using [node's deepEqual() algorithm](https://github.com/inspect-js/node-deep-equal) with strict comparisons (`===`) on leaf nodes and an optional description of the assertion `msg`.

Aliases: `t.deepEquals()`, `t.isEquivalent()`, `t.same()`

## t.notDeepEqual(actual, expected, msg)

Assert that `actual` and `expected` do not have the same structure and nested values using [node's deepEqual() algorithm](https://github.com/inspect-js/node-deep-equal) with strict comparisons (`===`) on leaf nodes and an optional description of the assertion `msg`.

Aliases: `t.notDeepEquals`, `t.notEquivalent()`, `t.notDeeply()`, `t.notSame()`,
`t.isNotDeepEqual()`, `t.isNotDeeply()`, `t.isNotEquivalent()`,
`t.isInequivalent()`

## t.deepLooseEqual(actual, expected, msg)

Assert that `actual` and `expected` have the same structure and nested values using [node's deepEqual() algorithm](https://github.com/inspect-js/node-deep-equal) with loose comparisons (`==`) on leaf nodes and an optional description of the assertion `msg`.

## t.notDeepLooseEqual(actual, expected, msg)

Assert that `actual` and `expected` do not have the same structure and nested values using [node's deepEqual() algorithm](https://github.com/inspect-js/node-deep-equal) with loose comparisons (`==`) on leaf nodes and an optional description of the assertion `msg`.

## t.throws(fn, expected, msg)

Assert that the function call `fn()` throws an exception. `expected`, if present, must be a `RegExp`, `Function`, or `Object`. The `RegExp` matches the string representation of the exception, as generated by `err.toString()`. For example, if you set `expected` to `/user/`, the test will pass only if the string representation of the exception contains the word `user`. Any other exception will result in a failed test. The `Function` could be the constructor for the Error type thrown, or a predicate function to be called with that exception. `Object` in this case corresponds to a so-called validation object, in which each property is tested for strict deep equality. As an example, see the following two tests--each passes a validation object to `t.throws()` as the second parameter. The first test will pass, because all property values in the actual error object are deeply strictly equal to the property values in the validation object.
```
    const err = new TypeError("Wrong value");
    err.code = 404;
    err.check = true;

    // Passing test.
    t.throws(
        () => {
            throw err;
        },
        {
            code: 404,
            check: true
        },
        "Test message."
    );
```
This next test will fail, because all property values in the actual error object are _not_ deeply strictly equal to the property values in the validation object.
```
    const err = new TypeError("Wrong value");
    err.code = 404;
    err.check = "true";

    // Failing test.
    t.throws(
        () => {
            throw err;
        },
        {
            code: 404,
            check: true // This is not deeply strictly equal to err.check.
        },
        "Test message."
    );
```

This is very similar to how Node's `assert.throws()` method tests validation objects (please see the [Node _assert.throws()_ documentation](https://nodejs.org/api/assert.html#assert_assert_throws_fn_error_message) for more information).

If `expected` is not of type `RegExp`, `Function`, or `Object`, or omitted entirely, any exception will result in a passed test. `msg` is an optional description of the assertion.

Please note that the second parameter, `expected`, cannot be of type `string`. If a value of type `string` is provided for `expected`, then `t.throws(fn, expected, msg)`  will execute, but the value of `expected` will be set to  `undefined`, and the specified string will be set as the value for the `msg` parameter (regardless of what _actually_ passed as the third parameter). This can cause unexpected results, so please be mindful.

## t.doesNotThrow(fn, expected, msg)

Assert that the function call `fn()` does not throw an exception. Any exception thrown by `fn()` will result in a failed test, whatever `expected` is. `expected`, if present, is only included in the failure's diagnostic output, as the kind of exception you did not expect; it does not cause other exceptions to pass. This matches [node's `assert.doesNotThrow()`](https://nodejs.org/api/assert.html#assertdoesnotthrowfn-error-message). `msg` is an optional description of the assertion.

Please note that the second parameter, `expected`, cannot be of type `string`. If a value of type `string` is provided for `expected`, then `t.doesNotThrow(fn, expected, msg)`  will execute, but the value of `expected` will be set to  `undefined`, and the specified string will be set as the value for the `msg` parameter (regardless of what _actually_ passed as the third parameter). This can cause unexpected results, so please be mindful.

## t.test(name, [opts], cb)

Create a subtest with a new test handle `st` from `cb(st)` inside the current test `t`.
`cb(st)` will only fire when `t` finishes.
Additional tests queued up after `t` will not be run until all subtests finish.

If `t`'s callback returns a Promise, and `t` has no plan and does not call `t.end()`, `cb(st)` may fire before that Promise settles, so that `t` can wait for the subtest.
`t` ends once the Promise has settled, and all of its subtests have finished.

Otherwise, if `t` has no plan, it ends once its subtests have finished, even if it was going to call `t.end()` later.
Set the `implicitEnd` option of `t` to `false` to make it wait for that call: `cb(st)` may still fire before it, but `t` ends once `t.end()` was called, and all of its subtests have finished.

Add subtests before `t` ends.
One that is added later may never run; if so, `t` fails when the process exits.

You may pass the same options that [`test()`](#testname-opts-cb) accepts.

## t.comment(message)

Print a message without breaking the tap output.
(Useful when using e.g. `tap-colorize` where output is buffered & `console.log` will print in incorrect order vis-a-vis tap output.)

Multiline output will be split by `\n` characters, and each one printed as a comment.

## t.match(string, regexp, message)

Assert that `string` matches the RegExp `regexp`. Will fail when the first two arguments are the wrong type.

## t.doesNotMatch(string, regexp, message)

Assert that `string` does not match the RegExp `regexp`. Will fail when the first two arguments are the wrong type.

## t.capture(obj, method, implementation = () => {})

Replaces `obj[method]` with the supplied implementation.
`obj` must be a non-primitive, `method` must be a valid property key (string or symbol), and `implementation`, if provided, must be a function.

Calling the returned `results()` function will return an array of call result objects.
The array of calls will be reset whenever the function is called.
Call result objects will match one of these forms:
  - `{ args: [x, y, z], receiver: o, returned: a }`
  - `{ args: [x, y, z], receiver: o, threw: true }`

The replacement will automatically be restored on test teardown.
You can restore it manually, if desired, by calling `.restore()` on the returned results function.

Capturing `console` methods (eg, `t.capture(console, 'log')`) does not capture tape's own TAP output, since the default output stream uses the `console.log` that existed when it was created.
Capturing `process.stdout.write` (or anything else that `console.log` writes through) will still capture tape's output.

Modeled after [tap](https://tapjs.github.io/tapjs/modules/_tapjs_intercept.html).

## t.captureFn(original)

Wraps the supplied function.
The returned wrapper has a `.calls` property, which is an array that will be populated with call result objects, described under `t.capture()`.

Modeled after [tap](https://tapjs.github.io/tapjs/modules/_tapjs_intercept.html).

## t.intercept(obj, property, desc = {}, strictMode = true)

Similar to `t.capture()``, but can be used to track get/set operations for any arbitrary property.
Calling the returned `results()` function will return an array of call result objects.
The array of calls will be reset whenever the function is called.
Call result objects will match one of these forms:
  - `{ type: 'get', value: '1.2.3', success: true, args: [x, y, z], receiver: o }`
  - `{ type: 'set', value: '2.4.6', success: false, args: [x, y, z], receiver: o }`

If `strictMode` is `true`, and `writable` is `false`, and no `get` or `set` is provided, an exception will be thrown when `obj[property]` is assigned to.
If `strictMode` is `false` in this scenario, nothing will be set, but the attempt will still be logged.

Providing both `desc.get` and `desc.set` are optional and can still be useful for logging get/set attempts.

`desc` must be a valid property descriptor, meaning that `get`/`set` are mutually exclusive with `writable`/`value`.
Additionally, explicitly setting `configurable` to `false` is not permitted, so that the property can be restored.

## t.assertion(fn, ...args)

If you want to write your own custom assertions, you can invoke these conveniently using this method.

```js
function isAnswer(value, msg) {
	// eslint-disable-next-line no-invalid-this
	this.equal(value, 42, msg || 'value must be the answer to life, the universe, and everything');
};

test('is this the answer?', (t) => {
	t.assertion(isAnswer, 42); // passes, default message
	t.assertion(isAnswer, 42, 'what is 6 * 9?'); // passes, custom message
	t.assertion(isAnswer, 54, 'what is 6 * 9!'); // fails, custom message

	t.end();
});
```

## var htest = test.createHarness([opts])

Create a new test harness instance, which is a function like `test()`, but with a new pending stack and test state. Like `test`, it has `.skip()`, `.only()`, `.onFinish()`, `.onFailure()`, and `.createStream()` methods.

By default the TAP output goes to `console.log()`. You can pipe the output to someplace else if you `htest.createStream().pipe()` to a destination stream on the first tick.

If you do not create a stream on the first tick, the harness runs by itself once it has a test: after `test.run()`, if `test.wait()` was called. Then, as with `test()`, a failing test, or one that never ends, makes the process exit with a nonzero code. If it has tests but never starts, for example because `test.run()` was never called, the tests that never ran are listed on stderr, and the process exits with a nonzero code. If you do create your own stream, the harness does not affect the exit code.

Available `opts`:
- `stream`: a stream to write to, instead of `console.log()`, when you do not create your own.
- `objectMode`: when `true`, write objects instead of TAP text, as with [`test.createStream()`](#var-stream--testcreatestreamopts).
- `exit`: set to `false` to leave the exit code alone. Tests that never end, or never ran, are then not reported.
- `autoclose`: set to `false` to leave the results open once the tests are done.
- `noOnly`: set to `true` to make `htest.only()` throw.

## test.only([name], [opts], cb)

Like `test([name], [opts], cb)` except if you use `.only` this is the only test case that will run for the entire process, all other test cases using `tape` will be ignored.

Check out how the usage of [the --no-only flag](#--no-only) could help ensure there is no `.only` test running in a specified environment.

## test.wait()

Defer running tests until `test.run()` is called, so that tests can be defined asynchronously, e.g. from test files that are loaded with `import()`, or from `<script>` tags in a browser. Call it before defining any tests, and before `test.createStream()`.

Without it, a test that is added after all the others have finished never runs. That makes the process exit with a nonzero code.

## test.run()

Start running the tests, after `test.wait()` was called.

```js
var test = require('tape');

test.wait();
test.createStream({ objectMode: true }).on('data', function (row) {
    console.log(row);
});

Promise.all(files.map(function (file) { return import(file); })).then(function () {
    test.run();
});
```

## var stream = test.createStream(opts)

Create a stream of output, bypassing the default output stream that writes messages to `console.log()`. By default `stream` will be a text stream of TAP output, but you can get an object stream instead by setting `opts.objectMode` to `true`.

### tap stream reporter

You can create your own custom test reporter using this `createStream()` api:

``` js
var test = require('tape');
var path = require('path');

test.createStream().pipe(process.stdout);

process.argv.slice(2).forEach(function (file) {
    require(path.resolve(file));
});
```

You could substitute `process.stdout` for whatever other output stream you want, like a network connection or a file.

Pass in test files to run as arguments:

```sh
$ node tap.js test/x.js test/y.js
TAP version 13
# (anonymous)
not ok 1 should be strictly equal
  ---
    operator: equal
    expected: "boop"
    actual:   "beep"
  ...
# (anonymous)
ok 2 should be strictly equal
ok 3 (unnamed assert)
# wheee
ok 4 (unnamed assert)

1..4
# tests 4
# pass  3
# fail  1
```

### TAP version 14

By default, the output is [TAP version 13](https://testanything.org/tap-version-13-specification.html), in which subtests are not distinguishable from their parents.
Pass [`--tap-version=14`](#--tap-version), or set the environment variable `NODE_TAPE_TAP_VERSION` to `14`, to get [TAP version 14](https://testanything.org/tap-version-14-specification.html) instead; use `13` to keep the current output even if the default changes.
Any other version is an error.

In version 14, every test is a "subtest": its assertions are indented, numbered from 1, and followed by a plan, and by a line in its parent with its overall result.
For example, a test named "math", with an assertion and a subtest named "addition", outputs this:

```
TAP version 14
# Subtest: math
    ok 1 - numbers exist
    # Subtest: addition
        ok 1 - adds
        1..1
    ok 2 - addition
    1..2
ok 1 - math

1..1
# tests 2
# pass  2

# ok
```

The plan at the end counts top-level tests, but the summary after it still counts assertions.
If tests overlap (for example, a parent makes an assertion while its subtest is running), what happens outside of the running subtest is only printed once that subtest ends.
Make sure that any [reporter](#pretty-reporters) you use supports version 14.
The version does not affect object streams.

### object stream reporter

Here's how you can render an object stream instead of TAP:

``` js
var test = require('tape');
var path = require('path');

test.createStream({ objectMode: true }).on('data', function (row) {
    console.log(JSON.stringify(row))
});

process.argv.slice(2).forEach(function (file) {
    require(path.resolve(file));
});
```

The output for this runner is:

```sh
$ node object.js test/x.js test/y.js
{"type":"test","name":"(anonymous)","id":0}
{"id":0,"ok":false,"name":"should be strictly equal","operator":"equal","actual":"beep","expected":"boop","error":{},"test":0,"type":"assert"}
{"type":"end","test":0}
{"type":"test","name":"(anonymous)","id":1}
{"id":0,"ok":true,"name":"should be strictly equal","operator":"equal","actual":2,"expected":2,"test":1,"type":"assert"}
{"id":1,"ok":true,"name":"(unnamed assert)","operator":"ok","actual":true,"expected":true,"test":1,"type":"assert"}
{"type":"end","test":1}
{"type":"test","name":"wheee","id":2}
{"id":0,"ok":true,"name":"(unnamed assert)","operator":"ok","actual":true,"expected":true,"test":2,"type":"assert"}
{"type":"end","test":2}
```

A convenient alternative to achieve the same:
```js
// report.js
var test = require('tape');

test.createStream({ objectMode: true }).on('data', function (row) {
    console.log(JSON.stringify(row)) // for example
});
```
and then:
```sh
$ tape -r ./report.js **/*.test.js
```

# install

With [npm](https://npmjs.org) do:

```sh
npm install tape --save-dev
```

# troubleshooting

Sometimes `t.end()` doesn’t preserve the expected output ordering.

For instance the following:

```js
var test = require('tape');

test('first', function (t) {

  setTimeout(function () {
    t.ok(1, 'first test');
    t.end();
  }, 200);

  t.test('second', function (t) {
    t.ok(1, 'second test');
    t.end();
  });
});

test('third', function (t) {
  setTimeout(function () {
    t.ok(1, 'third test');
    t.end();
  }, 100);
});
```

will output:

```
ok 1 second test
ok 2 third test
ok 3 first test
```

because `second` and `third` assume `first` has ended before it actually does.

To make `third` wait until `first` calls `t.end()`, set the [`implicitEnd` option](#testname-opts-cb) of `first` to `false`, or set the `NODE_TAPE_IMPLICIT_END` environment variable to `false` to do so for all tests:

```diff
-test('first', function (t) {
+test('first', { implicitEnd: false }, function (t) {
```

Returning a Promise (for example, by using an `async function`) has the same effect.

Alternatively, use `t.plan()`, which also makes `second` wait for the assertion in `first`:

```diff
var test = require('tape');

test('first', function (t) {

+  t.plan(2);

  setTimeout(function () {
    t.ok(1, 'first test');
-    t.end();
  }, 200);

  t.test('second', function (t) {
    t.ok(1, 'second test');
    t.end();
  });
});

test('third', function (t) {
  setTimeout(function () {
    t.ok(1, 'third test');
    t.end();
  }, 100);
});
```

# license

MIT

[package-url]: https://npmjs.com/package/tape
[npm-version-svg]: https://versionbadg.es/tape-testing/tape.svg
[npm-badge-png]: https://nodei.co/npm/tape.png?downloads=true&stars=true
[license-image]: https://img.shields.io/npm/l/tape.svg
[license-url]: LICENSE
[downloads-image]: https://img.shields.io/npm/dm/tape.svg
[downloads-url]: https://npm-stat.com/charts.html?package=tape
[codecov-image]: https://codecov.io/gh/tape-testing/tape/branch/master/graphs/badge.svg
[codecov-url]: https://app.codecov.io/gh/tape-testing/tape/
[actions-image]: https://img.shields.io/github/check-runs/tape-testing/tape/master
[actions-url]: https://github.com/tape-testing/tape/actions
