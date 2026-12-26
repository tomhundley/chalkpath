# How it works

Three small programs and one folder.

```
 chat client ──stdio──▶ chalkpath-mcp ─┐
                                       ├─▶ requests/ ─▶ Chalkpath.app ─▶ page (canvas)
 your script ─────────▶ ./chalkpath  ──┘   replies/  ◀─            └──▶ drawings.json
```

- **The app** (`src/main.swift`) owns the window, menus, files and preferences. It shows one local page and does little else.
- **The page** (`src/*.js`) is the whiteboard: drawing, tabs, reader, walkthroughs and sharing rules.
- **The connector** (`src/connector.swift`) speaks MCP to a chat client and turns each tool call into a request file.
- **The command line tool** (`chalkpath`) writes the same kind of file.

A request is a JSON file with an expiry time. The app looks for one several times a second, runs it, writes a reply with the same name and removes the request. Files were chosen over a
network port so that nothing on the network, and no web page, can reach the board.

## The page

There is no framework and no bundler. `index.html` loads each file in order, and each one adds a few global names.

| File | Holds |
|---|---|
| `settings.js` | Theme and settings, and how ink is lightened on a dark board. Loads first, so the right theme is there from the start |
| `book.js` | The document. Made by `tools/book.py` |
| `reader.js` | The document reader, links, verdicts and the handoff export |
| `letter.js` | The hand-drawn alphabet: every letter is a list of pen strokes |
| `library.js` | Drawings, tabs, names, trash and saving |
| `motion.js` | The marker, its timing and every other animation |
| `diagrams.js` | The kinds of drawing, their shapes and the shape guide |
| `connect.js` | What a connected chat may see and do |
| `tour.js` | The built-in walkthrough |
| `walk.js` | Follow: walkthroughs, the decision log and live agent steps |
| `handoff.js` | The walkthrough export |
| `surface.js` | The canvas, tools, pointer and keys, undo, and the entry point for requests |

## Ideas worth knowing before you change something

**One list of paths draws everything.** `outline()` and `writing()` turn a mark into pen strokes. The screen, the animation, thumbnails and exports all paint those same strokes, so they cannot
drift apart. `qa/stress.py` compares the finished animation with the still picture, pixel by pixel.

**Animation never touches the document.** The marks are added once, when an animation ends or is skipped. Undo sees a single change.

**Edits go through `edit(before, after)`.** It updates the drawing, records undo and saves. A new feature that changes marks should use it too.

**Every write from a chat needs a fresh revision.** `connect.js` keeps a copy of what the chat last read. If anything has changed, including your own edits, the write is refused. The chat can
never set `decision` to accepted.

**Nothing from outside becomes HTML.** Names, labels, passages and chat text reach the page through `textContent`. The two exports escape every value and carry no scripts.

**Themes are display only.** `prefs.ink()` changes colours for screen canvases. Exports and saved files never pass through it.

## Builds

`build.sh` compiles two Swift files, copies the page and signs the result for your Mac. `CHALKPATH_APP` sets where it goes. `CHALKPATH_TEST=1` makes a separate test app with its own identifier and
folder, plus a hook for `qa/native.py`. The real app does not contain that hook, and the script refuses to put a test build in an Applications folder.
