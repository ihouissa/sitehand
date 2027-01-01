# How it works

Plain HTML, CSS and JavaScript modules. No build step, no framework, no packages.

```mermaid
flowchart LR
  P[Person] --> A[app.js<br>screens and buttons]
  A --> C[calc.js<br>jobs, invoices, claims]
  C --> R[family/price.js<br>price rules]
  A --> S[store.js]
  S --> L[(localStorage<br>clients, quotes, jobs)]
  S --> I[(IndexedDB<br>recordings and files)]
  D[data.js<br>sample data] --> S
  F[family/ and sitehand.css<br>look] --> A
```

## The path of one point
1. A recording belongs to a place in a walk-through.
2. A point belongs to a recording. It is open, in the quote, not included, a question, or nothing to do.
3. "Add to quote" copies items from the price list into the quote as lines.
4. `Approve and send` stays closed while a point is open, a recording has no points, or a size is missing.
5. When the client accepts, the lines are copied into a job. The quote is then locked.
6. The job makes invoices or monthly claims.

## A note from another app
`Open notes` reads one file. [The format](../prototype/family/notes.md) is shared by the All Hands Build apps, with its test cases (`notes-cases.json`).

- `readNotes()` checks everything before the page shows anything: size, version, each field, and the first bytes and size of each photo. The browser must also be able to open each photo. One fault refuses the whole file.
- The open file is only in memory. Nothing is saved before a person chooses.
- `incoming.js` keeps a copy of the note in `notes`, and the line or point holds its id. The photos go in IndexedDB. When no line and no point uses a note, the note and its photos are deleted.
- `line.show` holds the photos that the client may see. It starts empty.

## Units and money
- Sizes are kept in metres and shown in metres or feet.
- The price rules are in `prototype/family/price.js`. All apps of All Hands Build share them, so do not change them only here. [The rules in words](../prototype/family/price.md).
- Money is rounded to cents on each line, then added. So the lines on paper always make the total.
- A claim is worked out from the start of the job, less the claim before. Small rounding differences do not grow.

## What was sent does not change
When a quote is sent, it gets a copy of the rates and the tax (`rates`). `quote()` uses that copy before the one in Settings (`ratesOf()`). The job takes the same copy, and its invoices and claims use it. A sent claim is stored whole. Data from an older version gets its copy once, when it opens (`freeze()`).

## Drawing the screen
The address after `#/` chooses the page. After each change, `draw()` makes the page again from the data, and puts the keyboard focus back. All text that a person typed goes through `esc()` before it goes in the page.

## Saved data
One object under the key `trade-demo-2` in `localStorage`. Recordings are in the IndexedDB database `trade-demo`. If the browser blocks both, the demo works until you close the page.

The app can be open in more than one tab. When one tab saves, the others take its data (`catchUp()`) and draw again. A form that was open before that does not save: it says why, and keeps the typed words on the screen.

## The painting example
`prototype/painting/` is a separate small demo for one trade: rooms, coats, hours and cans to buy. It measures in its own way, and it does take doors and windows off the wall area. Then it uses the same price rules as the main demo, with the price in whole dollars. The main demo does not.

## Tests
`npm test` runs `*.test.js`: the shared price cases, jobs and claims, the totals of the sample data, and the web server. The screens have no automatic test in this repository, except `prototype/flow.check.js`, which you run by hand in a browser.
