<p align="center"><img src="docs/images/icon.png" width="112" alt=""></p>
<h1 align="center">Chalkpath</h1>
<p align="center">A Mac whiteboard that you and your AI chat draw on together.<br>Draw the decision before you build it.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/walkthrough-dark.png">
  <img src="docs/images/walkthrough.png" alt="Chalkpath showing the example walkthrough, with a diagram on the left and its decision log on the right">
</picture>

Code review tells you whether the code does what you meant. It rarely tells you that you meant the wrong thing. A drawing
does. Put two paths side by side, the one you want and one that should be refused, and the gap between them is hard to miss.

Chalkpath is a small native Mac app for that kind of drawing. You sketch by hand. A connected AI chat can read the board and
draw on it too, one step at a time, giving the reason and the source for each step. You stay in charge of what it sees and
what counts as decided.

- **Free and open.** MIT licence, no account.
- **Local.** The app makes no network calls. Your drawings are one JSON file on your Mac.
- **Small.** Swift, WebKit and plain JavaScript. No third-party libraries in the app.

## Install

You need macOS 13 or later and Apple's command line tools. If you do not have them, run `xcode-select --install` first.

```sh
git clone https://github.com/tomhundley/chalkpath.git
cd chalkpath
./build.sh
open ~/Applications/Chalkpath.app
```

`build.sh` compiles the app on your Mac and puts it in the Applications folder inside your home folder. There is no
downloadable app yet, because that needs a paid Apple signing certificate. Building it yourself avoids the security warning.

**To update:** quit Chalkpath, then run `git pull && ./build.sh`.
If you loaded your own document, run `python3 tools/book.py` before you pull, and load yours again after.
**To remove:** delete `~/Applications/Chalkpath.app`. Your drawings stay in `~/Library/Application Support/Chalkpath` until you delete that folder too.

## Your first board in two minutes

1. Open the app and choose **Flowchart**.
2. Press **B** to drop a box at the pointer. Press **T**, type a few words, then press **Return**.
3. Press **A** and drag from the box to draw an arrow. Press **D** for a decision.
4. Press **P** and sketch a rough square. Press **C** and it becomes a clean one.
5. Press **Y** to watch the drawing retrace itself.

To see the bigger idea, click **Follow**, choose **Example**, then **Start walkthrough**. A made-up library works out its
rules for holding a book. Nine steps across four diagrams show where two systems disagree about Dana’s place in line.

## What it does

| | |
|---|---|
| **Six kinds of drawing** | Flowchart, architecture, sequence, data model, security and freehand. The first five each have a shape guide in the app with a worked example. Freehand has a [written example](docs/GUIDE.md#freehand-example-a-fork-by-a-stream) in the user guide instead. |
| **Hand-drawn, tidy when you want** | A marker writes out shapes and lettering. Clean up one sketch or all of them, and undo it if you liked the rough one. |
| **Draw with a chat** | Works with Claude Code, Codex, Gemini CLI and other local MCP clients. Sharing is off until you turn it on. Share one tab, view only or view and draw, or start a live walkthrough, which shares all of its new tabs. |
| **Follow a design** | A chat adds one documented step at a time: what, why, the security effect, and whether it rests on a requirement, code or an assumption. |
| **Read beside the board** | Open a requirements document next to the drawing and link each mark to the passage it comes from. |
| **Hand it over** | Export a PNG, or one HTML file with the diagrams, decisions, sources, notes and open questions. |
| **Tabs, trash and themes** | Many drawings open at once, 100 steps of undo in each, nothing deleted for good by accident, light and dark. |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/checkout-dark.png">
  <img src="docs/images/checkout.png" alt="In a checkout flowchart, “Paid?” branches to “Send receipt” for yes and “Try another card” for no. A handwritten note asks, “What if they close the page here?”">
</picture>

## Follow a link

In **Select**, click a box with a blue arrow or an underlined label. Hover to brighten the glow and see the destination.
A drawing opens in Select, even if its tab was closed. For an HTTPS link, review the address and choose **Open Link** or **Cancel**.
Drag to move a linked mark, or Shift-click to select it without following the link.

To add links locally, get the destination drawing ID from `./chalkpath drawings` and the active drawing and mark IDs from `./chalkpath status`.
Replace the sample IDs below before running the command.

```sh
./chalkpath send '{"op":"targets","drawingId":"overview-id","targets":{"box-id":{"drawing":"details-id"},"text-id":{"url":"https://example.org/guide"}}}'
```

The edit applies to the active drawing in one undo step. Set a mark’s target to `null` to unlink it.
Links follow renamed drawings and become inactive if the destination is in the trash.
A connected chat cannot set or read the destinations through the connector.

## Documentation

| Read this | For |
|---|---|
| [User guide](docs/GUIDE.md) | Every feature and keyboard shortcut |
| [Connect a chat](docs/CONNECT.md) | Setting up an MCP client, the four tools, what is shared |
| [Command line](docs/COMMAND-LINE.md) | Driving an open board from a script |
| [Your own document](docs/DOCUMENTS.md) | Loading your requirements into the reader |
| [File format](docs/FILE-FORMAT.md) | What is in `drawings.json` |
| [How it works](docs/ARCHITECTURE.md) | A tour of the code |
| [Roadmap](ROADMAP.md) | Mind maps and Windows |
| [Contributing](CONTRIBUTING.md) | Reporting bugs, building, testing, sending changes |
| [Security](SECURITY.md) | The trust model and how to report a problem |

## Roadmap

Two things come next: **mind maps** and a **Windows app**. Neither exists yet. [The roadmap](ROADMAP.md) says what each one means and
where help would count most.

## Good to know

- Chalkpath runs on the Mac only, and the interface is in English.
- It is built for one person and their chat clients on one Mac. There is no live sharing between people.
- Chalkpath has not been tested with VoiceOver. Reports are very welcome.
- Turning on sharing lets **every** local chat client that uses the Chalkpath connector read that tab, or all the new tabs of a live walkthrough. Pausing a walkthrough leaves those tabs readable. **Stop** ends its access. A chat may send what it reads to its own AI provider.

## Licence

[MIT](LICENSE) © 2026 Tom Hundley. Built with the help of AI coding tools.
