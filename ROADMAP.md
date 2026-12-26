# Roadmap

This is a direction, not a promise. There are no dates. If you want to help with either item, open an issue before you start so
we can agree on the shape of it.

## Next: mind maps

A seventh kind of drawing, for the stage before there is a flow to draw.

- Start from one idea and add branches from the keyboard: one key for a child, one for a sibling.
- Branches arrange themselves, and you can still drag one where you want it.
- Collapse and expand a branch.
- Turn a branch into a flowchart or architecture drawing in a new tab.
- A chat can suggest branches through the same connector, with the same undo and the same sharing rules.
- Paste an indented list to make a map, and copy a map back out as one.

The open question is how a branch remembers its parent. Today every mark stands alone, and an arrow does not know which boxes it
joins. Mind maps need that link, and flowcharts would gain from it too.

## Next: a Windows app

The same boards, the same file and the same connector on Windows.

What helps: the board, tools, reader and walkthroughs are plain web code in `src/`, with no Mac-only libraries. What has to be written is
the part around them, which is Swift today:

| Part | On the Mac | Needed on Windows |
|---|---|---|
| Window, menus, save panels | AppKit in `src/main.swift` | A native window |
| The page | WebKit | WebView2 |
| Messages from page to app | `window.webkit.messageHandlers.studio` | A small bridge, so the page does not care which system it is on |
| Chat connector | `src/connector.swift` | The same four tools over stdio |
| Lettering for unusual characters | Chalkboard SE font | A substitute |
| Shortcuts | Command key | Control key, in the code and in the help text |

The first step is to move the page's messages behind one bridge, which can happen on the Mac today.

## Later, if people want it

- A signed download, so nobody needs the command line tools.
- Loading a document from inside the app instead of rebuilding.
- Arrows that stay attached when a box moves.
- SVG export.
- VoiceOver testing and fixes. Chalkpath has not been tested with VoiceOver. See [Test the first drawing and sharing controls with VoiceOver (#1)](https://github.com/tomhundley/chalkpath/issues/1).
- A worked example for Freehand in the [user guide](docs/GUIDE.md). See [Add a worked example for Freehand (#2)](https://github.com/tomhundley/chalkpath/issues/2).

## Not planned

- Accounts, a cloud service or tracking.
- A built-in AI model or API keys. The chat you already use does that part.
