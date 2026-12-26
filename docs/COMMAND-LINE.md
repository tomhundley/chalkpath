# Command line

`./chalkpath` drives the board that is open on your Mac. It needs Python 3, which comes with Apple's command line tools. The app must be running.

This is for you and your own scripts. It ignores the sharing switch and can see and change every drawing. To give a chat limited access, use the
[connector](CONNECT.md).

## Look

```sh
./chalkpath status              # the open drawing, its marks and the visible area
./chalkpath drawings            # every drawing, with ids
./chalkpath look ~/view.png     # a picture of the window
./chalkpath image ~/board.png   # a clean picture of the drawing
./chalkpath read                # the passage open in the reader
```

## Change

`undo`, `redo`, `fit` and `tidy` work the same way. Everything else is JSON, given to `send` or piped to it:

```sh
./chalkpath send '{"op":"new","name":"Checkout","kind":"flow"}'

./chalkpath send '{"op":"draw","items":[
  {"type":"box","x":400,"y":190,"w":260,"h":110,"text":"Take payment"},
  {"type":"arrow","x":670,"y":245,"w":110,"h":0},
  {"type":"diamond","x":790,"y":165,"w":210,"h":160,"text":"Paid?","color":"#8651c9"}]}'

./chalkpath send < drawing.json
```

| `op` | Fields | Does |
|---|---|---|
| `new` | `name`, `kind` | New drawing in a new tab |
| `switch` | `id` | Opens a drawing |
| `draw` | `items` (1 to 50), `speed` (0.25 to 6) | Draws marks as one undo step. Same marks as [the connector](CONNECT.md#draw_on_board), plus `width` for line thickness |
| `change` | `id`, then `changes`, or `dx` and `dy` | Edits or moves one mark |
| `remove` | `id` | Removes one mark |
| `undo`, `redo`, `fit` | | As in the app |
| `tidy` | `all` | Tidies one sketch, or all of them |
| `read` | `passage`, `show`, `play` | Opens the reader. `passage` is a number, or a section such as `"4.2"` |
| `link` | `id` | Links a mark to the open passage |
| `review` | `passage`, `flag`, `note` | Records `unmet`, `partial`, `wrong` or `met`. The note is required, and `passage` must be the number that is showing |
| `guide` | `kind` | Opens the shape guide |
| `follow`, `choose` | | Opens the Follow window or the drawing type window |
| `window` | | Where the window is, and whether the last save worked |

Add `"drawingId"` to an edit, with the id from `status`, and the command is refused if a different drawing is open.

## Exit

Replies are JSON on standard output. An error is printed as plain text and the exit code is 1. After **No acknowledgement**, which can take a minute, check that the app is open and look at the board before you
repeat a command, because it may have worked.
