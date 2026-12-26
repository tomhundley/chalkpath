# File format

Every drawing is in `~/Library/Application Support/Chalkpath/drawings.json`. It is plain JSON. Quit the app before you edit it, and keep a copy. The app checks the main structure when
it opens and refuses a file it does not understand.

```jsonc
{
  "version": 2,
  "active": "id of the open drawing, or null",
  "tabs": ["ids of open drawings, in order"],
  "foldTabs": false,
  "drawings": [
    {
      "id": "…", "name": "Checkout", "untitled": false,
      "updated": 1798275600000,        // milliseconds since 1970
      "deleted": 1798275600000,        // only when in Trash
      "tabColor": "Teal",              // only when chosen by hand
      "selection": null, "viewWidth": 1200, "viewHeight": 700,
      "doc": { }                       // the drawing, below
    }
  ]
}
```

## A drawing

| Field | |
|---|---|
| `version` | `1` |
| `diagram` | `flow`, `arch`, `sequence`, `data`, `security` or `free` |
| `items` | The marks, from back to front |
| `undo`, `redo` | Changes, each with the marks `before` and `after` |
| `view` | `x`, `y` and zoom `z` |
| `passage`, `readerOpen` | Where the reader was |
| `reviews` | Verdicts and notes, by passage key |
| `story` | Only in a walkthrough: its `id`, `purpose` and `entries` |

## A mark

```json
{ "id": "…", "type": "box", "x": 400, "y": 190, "w": 260, "h": 110, "text": "Take payment",
  "color": "#19263f", "width": 3.5, "size": 30, "by": "assistant", "decision": "inferred", "links": ["P045-…"] }
```

- `x`, `y`, `w` and `h` mean the same as in [the connector](CONNECT.md#draw_on_board). A `stroke` has `points` instead.
- `by` is `assistant` for a mark added by a chat or the command line. It is missing on yours.
- `decision` is `open`, `inferred` or `accepted`. Missing means `open`.
- `links` are passage keys: the passage number and a short hash of its words.
- On a box or text mark, optional `target` holds either `{"drawing":"drawing-id"}` for a different drawing in this library or `{"url":"https://example.org/guide"}` for a browser reference. Removing the link removes this field.
- `neat` marks a tidied sketch. `amended` marks one edited after its walkthrough step.

## Other files in the folder

| | |
|---|---|
| `requests/`, `replies/` | Short-lived messages from the connector and the command line |
| `board.lock` | Stops a second copy of the app from opening the same file |
| `view.png` | The last picture from `./chalkpath look`, if you gave no path |

Settings are kept apart, in the macOS preferences for `io.github.tomhundley.chalkpath`, under `theme` and `whiteBoard`.
