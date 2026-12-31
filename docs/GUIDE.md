# User guide

[Drawings and tabs](#drawings-and-tabs) · [Drawing](#drawing) · [Shape guide and replay](#shape-guide-and-replay) · [Reading a document](#reading-a-document) · [Following a design](#following-a-design) · [Exports](#exports) · [Settings](#settings) · [Shortcuts](#shortcuts) · [Problems](#problems)

## Drawings and tabs

Everything saves by itself. The word **Saved** in the top bar confirms it.

- **New drawing.** Click **+** or press ⌘N, then pick a kind. The kind sets which shapes are in the toolbar. Change it at any time from the drawing type button in the top bar. Your marks stay.
- **Name.** ⌘S names a new drawing. Double-click a tab to rename it.
- **Tabs.** Open drawings are listed on the left. Drag a tab to move it. Click its icon to give it a colour. The button at the top left folds the list down to icons.
- **Find.** ⌘O shows every drawing, with search.
- **Copy.** ⇧⌘S makes an independent copy, including its links and notes.
- **Delete.** Choose **Delete drawing…** under •••. It goes to Trash, where it stays until you restore it. Trash is a tab in the ⌘O window. There is no button to empty it.

Closing a tab does not delete the drawing.

## Drawing

- **Pen (P).** Draw freely. Hold Shift for a straight line.
- **Shapes.** B drops a box at the pointer, O an oval, D a decision diamond. Each kind of drawing adds its own shapes to the toolbar: people, databases, lifelines, table boxes and so on. Click one, then click the board to place it or drag to size it.
- **Arrows and lines (A, L).** Drag from start to end. Drag either end later to move it. An arrow does not stay attached to a shape when you move the shape.
- **Words (T).** Labels the selected shape, or starts new text. Return finishes, Shift-Return adds a line, Escape cancels. Double-click any shape to edit its words.
- **Tidy (C).** Turns the selected sketch, or your last one, into a clean box, oval, diamond, line or smoother stroke. Shift-C tidies every sketch.
- **Select (V).** Click a mark to move it, resize it, or change its colour and thickness.
- **Move around.** Scroll to pan. Hold ⌘ and scroll, or pinch, to zoom. Hold Space and drag to move the paper. F fits the drawing in the window.
- **Undo (⌘Z).** Each drawing keeps its last 100 changes, even after you quit. A group drawn by a chat is one change.

## Shape guide and replay

Press **G** for a worked example of each kind of diagram. The marker draws it while the key lights up what each shape means. Pause it, drag the
slider, or click a shape to place one on your board. **Example in new tab** gives you a copy to edit.
Freehand has no page there. Try [the written example](#freehand-example-a-fork-by-a-stream) below.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/guide-dark.png">
  <img src="images/guide.png" alt="The shape guide, showing a flowchart being drawn above a key to its shapes">
</picture>

Press **Y** to watch your own drawing being drawn again. It changes nothing. Press Y or Escape to stop.

If **Reduce Motion** is on in macOS, Chalkpath skips these animations.

### Freehand example: a fork by a stream

Use Freehand when a rough picture says enough and you need no special shapes. This one compares two paths from a trail to a stream.
The finished sketch has four strokes. Let go at the end of each one, because ⌘Z takes back one stroke at a time.

1. Close the shape guide if it's open. If you see **Switch tools for this tab**, press Escape. Press ⌘N unless you already see **Start with a
   blank board and the right shapes.** Choose **Freehand**, then press **P** for the pen.
2. **The stream.** Draw one wavy line from left to right, near the top of the board.
3. **The trail.** Draw up from the bottom and stop halfway to the stream. This is the fork.
4. **The left path.** Start at the fork, draw up and to the left, and stop at the stream.
5. **The right path.** Start at the fork again and draw up and to the right. This time, run past the stream on purpose.
6. Press ⌘Z once. Only the right path disappears. The stream, the trail and the left path stay.
7. Draw the right path again from the fork. Stop at the stream, as the left path does.
8. Choose **Export PNG…** from the File menu or press ⇧⌘E. Pick where to save the picture, then open it. It should show the stream above a
   trail that forks in two. Both paths end at the stream, neither crosses it, and the stroke you undid is not there.

## Reading a document

Press **R** to open the document beside the board. The app comes with a made-up example. [Load your own](DOCUMENTS.md) with a small script.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/reader-dark.png">
  <img src="images/reader.png" alt="The document reader open beside a drawing, with a mark linked to section 3.2">
</picture>

- Use ↑ and ↓ to go passage by passage, or pick a section from the list. **Read along** moves a highlight at reading pace. It makes no sound and does not listen.
- **Link a mark.** Select it, go to the passage it comes from and click **Link selection**. **Find on board** steps through the marks linked to a passage.
- **Say how sure you are.** Each mark is an open question, an assumption or an accepted design. A mark drawn by a chat always starts as an assumption. Only you can accept it.
- **Check the real system.** Give a passage a verdict: unmet, partial, wrong or met. **Met** needs a note that says how you know.

Notes and verdicts belong to one drawing. They are not part of undo, and clearing the board keeps them.

## Following a design

**Follow** builds a design up step by step. Each step has a title, a reason, a security note and a label that says what it rests on:

| Label | Meaning |
|---|---|
| Requirement | A linked passage says so |
| Code reference | Someone read the code, and gives the file, line and version |
| Mismatch | The document and the code disagree |
| Extra scope | A proposal nobody asked for |
| Assumption | Not checked |
| Open question | Someone has to decide |

There are three ways in:

- **Example** plays the built-in walkthrough. Pause, press **Next** or change the speed.
- **Live agent** lets a connected chat add the steps. Choose the diagrams first. See [Connect a chat](CONNECT.md).
- **Decision log** opens the steps of a walkthrough you already have. Start it from one of that walkthrough's drawings.

Click or draw at any point and Follow pauses. Add your own note to any step. If someone later edits or removes a step's marks, the log says so.

A code reference is what the chat told you. Chalkpath checks that it looks like a file, line and version. It does not open the file.

## Exports

- **Picture.** ⇧⌘E saves a PNG on a white background.
- **Engineering handoff,** in the document reader. One HTML file with the numbered drawing, the state of each mark, its passages, your verdicts, and the text of every passage that is still unlinked. That is nearly the whole document.
- **Export with notes,** in Follow. One HTML file with every diagram of the walkthrough, the decision log, your notes and the cited passages.

The HTML files work offline and need nothing else. They open in light or dark, whichever the reader's computer uses, and print in light. Read them before you send them, because they include your notes and parts of the document.

## Settings

Press **⌘,** or use the half-filled circle at the right end of the top bar. The View menu has the same choices.

- **Appearance:** System, Light or Dark.
- **Keep the board white in Dark.** The dark board shows dark ink lighter so that you can read it. This changes the screen only. Saved colours and exports stay the same.

## Shortcuts

| Key | Does | Key | Does |
|---|---|---|---|
| P | Pen | ⌘N or ⌘T | New drawing |
| V | Select | ⌘O | All drawings |
| B, O, D | Box, oval, decision | ⌘S | Name and save |
| A, L | Arrow, line | ⇧⌘S | Save a copy |
| T | Text | ⇧⌘E | Export PNG |
| E | Eraser | ⌘W | Close tab |
| H, or hold Space | Move the paper | ⌘1 to ⌘9 | Go to a tab |
| C, ⇧C | Tidy one, tidy all | ⌃Tab, ⌃⇧Tab | Next tab, previous tab |
| 1 to 6 | Ink colour | ⌘Z, ⇧⌘Z | Undo, redo |
| F, 0 | Fit, actual size | ⌘, | Settings |
| + and − | Zoom | ⌥↑, ⌥↓ on a tab | Move the tab |
| G | Shape guide | F2 on a tab | Rename |
| Y | Replay | R | Document reader |
| Delete | Remove the selection | ? | Help |

## Problems

**`xcrun: error` when building.** Run `xcode-select --install` and try again.

**“… holds another app. Choose another place.”** `build.sh` will not write over an app with a different identifier. Move that app, or set `CHALKPATH_APP` to another path.

**“Save failed” in the window title.** Your changes are still on screen. Free some disk space or fix the folder's permissions, then press ⌘S before you quit.

**“Unable to read the board.”** The app will not start over a damaged file, and has not changed it. Move `~/Library/Application Support/Chalkpath/drawings.json` somewhere safe and open the app again for an empty library.

**A second copy will not open.** Only one Chalkpath runs at a time, to protect your file.

**Back up** by quitting the app and copying `drawings.json`.
