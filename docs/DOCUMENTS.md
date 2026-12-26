# Your own document

The reader opens one document, which is built into the app. Out of the box that is [the example](../examples/library-holds.md). To use your own, turn a Markdown file into the
reader's format and build again:

```sh
python3 tools/book.py ~/Documents/requirements.md
./build.sh
```

Quit and reopen Chalkpath, then press **R**. Nothing leaves your Mac.

## What it reads

| Markdown | In the reader |
|---|---|
| `#` on the first line | The title |
| `##`, `###`, `####` | Sections, listed in the section menu |
| A line of text | One passage |
| `-`, `*`, `+` or `1.` | One passage for each item |
| Tables | One passage for each row, with the column names beside the values |

Bold, italics, code marks and link addresses are removed and their words kept. If the introduction, before the first section, says something like “version 1.2”, that number is shown too.
Code blocks are not recognised: every line becomes a passage, and a line that starts with `#` becomes a section. For a Word file,
[Pandoc](https://pandoc.org) makes Markdown that works well with one line per paragraph:

```sh
pandoc -t gfm --wrap=none requirements.docx -o requirements.md
```

## Good to know

- **Editing a passage breaks its links on purpose.** A link belongs to the exact words and their position. When either changes, the reader shows **Source changed**, so you know to look again. Your verdict and note on it stop showing too. They stay in `drawings.json`. Adding a passage near the top moves everything after it.
- **The Example walkthrough disappears** while another document is loaded, because its steps cite the library's rules. Run `python3 tools/book.py` with no file, then `./build.sh`, to bring it back.
- **Do not publish a private document.** This writes your text into `src/book.js`. Run `python3 tools/book.py` before you commit, or do not share that copy. The built app holds the text too.
