# A note that goes from one app to another

A person writes, says or photographs something in one app, and needs it in another. There is no live link between the apps. The person saves **one file** and opens it in the other app.

| File | What |
|---|---|
| `notes.js` | Writes and reads the file. No packages |
| `notes-cases.json` | Good and bad files. Every reader must give the same answer |
| `notes.test.js` | Runs the cases |

```json
{
  "format": "allhandsbuild-notes", "version": 1, "app": "barrow", "made": "2026-12-28T09:30:00.000Z",
  "notes": [{
    "from": { "app": "barrow", "kind": "note", "id": "0b1c…" },
    "text": "", "voice": { "words": "Bathroom wall has water damage.", "checked": false, "seconds": 6, "sound": null },
    "place": "Level 2", "site": "Harbour Lane Apartments", "person": "Joe", "employer": "", "day": "2026-12-28", "photos": ["p1"]
  }],
  "files": [{ "id": "p1", "type": "image/jpeg", "data": "…" }]
}
```

## One note
| Field | Meaning |
|---|---|
| `from` | Where the note was made first: `app`, `kind` (`note`, `point`, `issue`, `problem`) and its `id` there. It never changes, also when a second app sends the note on. Two files with the same `from` hold the same note |
| `title` | Short, if the app has one |
| `text` | What the person typed |
| `voice` | What the person said. `words`: as text. `checked`: a person read the words; without it, a computer wrote them. `sound`: the id of the recording, only when the sender chose to add it |
| `place`, `site` | The room or part, and the address or the name of the site |
| `person`, `employer` | Who made the note |
| `day` | The day that it is about, like `2026-12-28` |
| `urgent` | `true` when it cannot wait |
| `photos` | Ids from `files` |

`from` and `day` must be there, and at least one of: title, text, words, sound, photo. The other fields can be left out.

## Who fits how
| | Barrow | Sitehand | Goodrepair |
|---|---|---|---|
| `from.kind` | `note` or `issue` | `point` of a visit | `problem` of an inspection |
| `title` | none | the point | the problem |
| `text` | the typed words | the words of a note | the note of the problem |
| `voice` | the recording and its words | the recording | none |
| `place`, `site` | area, site | place, address of the client | room or item, property |
| `day` | day of the note | day of the visit | day of the inspection |
| `urgent` | priority `urgent` | none | `urgent` |

Barrow writes this file and Sitehand reads it. Goodrepair does neither yet.

## Rules for the app that writes
- Check first that this person may take the note out, and write it in the change log.
- **The file leaves the protection of the app.** Say before saving what is in it, and that anybody who has the file can read it.
- Leave out the position, videos and documents. Add the sound only when the person chooses it.

## Rules for the app that reads
- The file is from outside: do not trust it. `readNotes()` checks the size, the version, each field and the first bytes of each photo. A file is good as a whole or it is refused, with a sentence for the person.
- Show texts as text, never as HTML.
- Change nothing that is saved before the whole file is good.
- When a note with the same `from` is already there, ask before you add it again.
- Do not show a photo or a word of the note to a client unless the person chooses it.
- A note has no price. Do not make one up.

Limits: 60 MB for the file, 50 notes, 10 photos for each note, 12 MB for each photo or sound, 60 million pixels. A new field that an old reader can leave out keeps version 1. A change of meaning makes version 2.
