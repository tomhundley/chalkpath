# Holding a Book

Maple Street Library. Example requirements, version 1.2. The library, its readers and its software are made up.

| Item | Detail |
|---|---|
| Systems | Library website, Holds service, Catalog |
| Owner | Circulation desk |
| Status | Draft for review |

## 1. Overview

A reader can ask for a book that is out on loan. The library calls this a hold. When a copy comes back, the next reader in line gets it.
Readers have asked one question more than any other: when will it be my turn? This document sets the rules that let us answer honestly.

### 1.1 Goals

- One waiting line for each title, in an order a reader can understand.
- A reader hears from us once, and only when a copy is really waiting.
- No reader can see what another reader borrows.

### 1.2 Out of scope

- Buying more copies when a line gets long.
- Loans between libraries.

## 2. Terms

| Term | Meaning |
|---|---|
| Hold | A request for the next available copy of a title |
| Line | All open holds for one title, in order |
| Place | A position in the line, starting at 1 |
| Pickup shelf | The shelf where a copy waits for its reader |
| Pause | A reader keeps a place in line without being offered a copy |

## 3. Placing a hold

### 3.1 Who can place one

A reader needs a library card that is active and has no block on it.
The Holds service checks the card itself. It does not rely on a check made by the website.

### 3.2 The order of the line

The line is ordered by the time the reader pressed Place hold, not by the time any system received it.
A hold placed at the desk uses the time the librarian saved it.
There is one line. The Catalog keeps it, and every screen shows the place that the Catalog reports.

### 3.3 What the reader sees

After placing a hold the reader sees their place in line, read back from the Catalog.
If the place cannot be read back, the page says that the hold was received and that the place is not known yet. It does not guess.

### 3.4 Limits

| Reader | Open holds |
|---|---|
| Child | 5 |
| Adult | 10 |
| Book club | 25 |

## 4. When a copy comes back

### 4.1 Choosing the reader

The next copy goes to the first reader in line whose hold is not paused.
A paused reader keeps their place. The copy is offered to the next reader, and nobody else moves.

### 4.2 Telling the reader

The reader gets one message, after a librarian has put the copy on the pickup shelf.
Check that the hold is still open just before the message goes out. A reader may have cancelled that morning.
The copy waits for seven open days. Days when the library is closed do not count.

### 4.3 Collecting it

A librarian matches the card to the name on the hold before handing over the copy.
If the seven days pass, the copy goes to the next reader and the first reader is told.

## 5. Privacy

A hold shows what someone wants to read. Treat it as private.
Staff see a reader's open holds only while serving that reader. Past holds are deleted after 30 days.
Messages on a lock screen say that an item is ready. They do not name the title.

## 6. Examples to check

| Case | What happens | Expected |
|---|---|---|
| H01 | Ana places the only hold on a title | Place 1 |
| H02 | Dana presses Place hold online at 9:02. Sam's hold is saved at the desk at 9:04 | Dana is ahead of Sam |
| H03 | The first reader is paused when a copy comes back | The second reader is offered it |
| H04 | A reader cancels an hour before the message is due | No message to that reader |

## 7. Open questions

- What should a reader see when the website and the Catalog disagree?
- Can staff look up a deleted hold after a complaint?
- Should a book club wait in the same line as everyone else?
