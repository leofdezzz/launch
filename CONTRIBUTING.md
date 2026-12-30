# Contributing

```bash
npm run setup
npm test
```

One test file on its own: `node --test tests/unit.test.mjs` (a second or two). `tests/film.test.mjs` drives Chrome and FFmpeg.

- A film never shows something that was not filmed. A change that makes it easier to fake a take will not be merged.
- A new check needs a test with a film that fails it.
- After a change to how takes or cuts are drawn, render `examples/ridge` and look at the frames. Passing tests do not mean it looks right.
- Do not edit files in `takes/`. Film them again.

## Windows

Tested on native Windows (Node.js v26.13.1, PowerShell, without WSL):

- `node --test tests/unit.test.mjs` passes (`18/18`, exit code `0`, ~5 s) directly on Windows.
- `npm run setup` installs dependencies and finds HyperFrames plus `ffmpeg`/`ffprobe`, but always exits `1` on native Windows because `doctor()` fails the terminal takes check unconditionally when `process.platform === 'win32'` (even if `python3` and `bash` are installed). Also, `findChrome()` does not check Windows installation paths, so Chrome is only detected if `LAUNCH_CHROME`, `PUPPETEER_EXECUTABLE_PATH`, or `CHROME_PATH` points to the executable. It also prints a Node `[DEP0190]` deprecation warning for spawning with `shell: true` and arguments.
- For filming terminal takes on Windows, use WSL or import a `.cast` file.
