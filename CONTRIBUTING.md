# Contributing

Thank you for looking. Bug reports, documentation fixes and small improvements are all welcome.

## Report a bug

Open an issue with what you did, what you expected and what happened. Add your macOS version, and a screenshot if it is about how
something looks. Please draw a small made-up example instead of attaching your real `drawings.json`: it holds every drawing you have.

For a security problem, follow [SECURITY.md](SECURITY.md) instead.

## Suggest something

Open an issue first for a new feature or a large change. The [roadmap](ROADMAP.md) says what is next and what is not planned.
Documentation fixes and small bug fixes can come straight as a pull request.

## Build and test

You need what the [README](README.md#install) lists, plus Google Chrome for the page checks. Run everything from the top folder of the repository.
If you work with an AI coding tool, point it at [AGENTS.md](AGENTS.md).

```sh
python3 -m venv .venv && source .venv/bin/activate
python3 -m pip install -r qa/requirements.txt      # Playwright and Pillow
CHALKPATH_APP="$PWD/qa/Chalkpath.app" ./build.sh   # a copy to test, apart from the one you use
qa/all.sh                                          # every page check, one at a time
qa/all.sh library sidebar                          # only the ones you name
```

Use `qa/Chalkpath.app` only for the automated checks. Opening it as a Mac app uses your usual drawings.
For a separate drawing library, use the native test build below.

The page checks use Google Chrome, headless and offline, with an empty library. They never open your installed app or your drawings.
They take about two minutes.

The checks test the built copy, not `src/`, so run the `./build.sh` line again after each edit. When a check fails, `qa/all.sh` prints the end of its log. The rest is
in `qa/<name>.log`. `sizes` fails if the controls overlap the canvas or each other. See `qa/sizes.log` for affected widths.

To check the Mac app itself, build the separate test app. It has its own identifier, settings and drawing folder:

```sh
CHALKPATH_TEST=1 CHALKPATH_APP="$PWD/qa/Chalkpath QA.app" ./build.sh
python3 qa/native.py
```

This one opens a window in the background for a few seconds. Leave the keyboard alone while it runs.

| Check | Covers |
|---|---|
| `builds` | `build.sh`, and that a test build can never replace the real app |
| `document` | The Markdown converter and the example document |
| `connector` | The MCP connector over stdio |
| `themes` | Light, dark, settings, text contrast, small windows |
| `sizes` | Toolbars at 23 window widths |
| `library`, `sidebar` | Tabs, trash, names, saving and failed saves |
| `interactions`, `stress`, `check` | Drawing, undo, the shape guide and replay |
| `restore` | Drawing by hand while a chat draws, and restarting |
| `follow`, `passage-label`, `play` | Walkthroughs, sharing rules, passage menu labels, exports |

## Send a change

- Keep a pull request to one thing and say why it is needed.
- Add or update a check for behaviour you change, and run `qa/all.sh`.
- Match the code around you: plain JavaScript, no build step for the page and no third-party libraries in the app.
- Words on screen are short and plain.
- Text from a drawing, a document or a chat is never trusted. Put it on the page with `textContent`, and escape it in exports.
- If you add a script or style sheet to `src/`, load it in `src/index.html` and add it to the `cp` line in `build.sh`.
- If you edit `examples/library-holds.md`, run `python3 tools/book.py` and commit both files.
- AI tools are fine. Say that you used one, and send only code that you have read, run and can explain.

Your contribution is released under the [MIT licence](LICENSE).

Be kind. Assume the other person means well. The maintainer may close a discussion that stops being useful.
