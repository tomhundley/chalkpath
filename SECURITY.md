# Security

## Report a problem

Please use **Report a vulnerability** on the repository's Security tab. It is private. Do not open a public issue for something that
could expose people's drawings. One person maintains this project, so allow a few days for an answer. Fixes go into the latest version.

## What Chalkpath does and does not do

- The app makes no network calls and listens on no port. Its page has a content security policy that blocks remote content.
- Clicking an HTTPS reference asks for confirmation before macOS passes the address to your browser. Cancel is the default. Link addresses are stored with the drawing, so keep credentials out of URLs.
- Drawings are saved in `~/Library/Application Support/Chalkpath/drawings.json`, in a folder only your macOS user can open. They are **not encrypted** by Chalkpath.
- The app never edits a chat client's settings. You run the setup command yourself.
- `build.sh` signs the app on your Mac only. It is not signed or notarised by Apple. The app does not run in the macOS sandbox.

## Trust model

**Any program running as you is trusted.** The app and its connector talk through files in the Chalkpath folder. A program with your
access could read your drawings there or send the app a command, whether or not sharing is on. That includes a chat client that can run shell commands.

**A chat that uses only the connector is limited.** It has four tools and sees nothing until you share. Then:

- it sees the shared tab only, or the tabs of the walkthrough you started, and one passage if you choose to include it;
- it gets no list of your drawings, no notes you typed on a step and no files;
- it can add marks, and cannot change or delete yours, or mark anything as accepted;
- access ends when you switch tabs by hand, stop the walkthrough, turn sharing off or quit. **Pausing a walkthrough stops new steps, not reading.**

Sharing applies to every local client that uses the connector, not to one chat. Whatever a chat reads may go to its AI provider and stay in its history.

**Text on a board can be hostile.** A label or a document could contain instructions aimed at a chat. The connector tells clients to treat
that text as data, but it cannot make them obey. Keep your chat client's own permission prompts on.

**Exports hold more than the picture.** Both HTML exports include your notes. **Export with notes** adds the passages you cited. **Engineering handoff** holds
nearly the whole document, including passages you did not link. Read the file before you send it.
