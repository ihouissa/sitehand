# How it works

Plain HTML, CSS and JavaScript modules. No build step, no framework, no packages.

```mermaid
flowchart LR
  P[Person] --> A[app.js<br>screens and buttons]
  A --> C[calc.js<br>all sums]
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

## Units and money
- Sizes are kept in metres and shown in metres or feet.
- Money is rounded to cents on each line, then added. So the lines on paper always make the total.
- A claim is worked out from the start of the job, less the claim before. Small rounding differences do not grow.

## What was sent does not change
When a quote is sent, it gets a copy of the rates and the tax (`rates`). `quote()` uses that copy before the one in Settings. The job takes the same copy, and its invoices and claims use it. A sent claim is stored whole. Data from an older version gets its copy once, when it opens (`freeze()`).

## Drawing the screen
The address after `#/` chooses the page. After each change, `draw()` makes the page again from the data, and puts the keyboard focus back. All text that a person typed goes through `esc()` before it goes in the page.

## Saved data
One object under the key `trade-demo-2` in `localStorage`. Recordings are in the IndexedDB database `trade-demo`. If the browser blocks both, the demo works until you close the page.

## The painting example
`prototype/painting/` is a separate small demo for one trade: rooms, coats, hours and cans to buy. It has its own sums, and it does take doors and windows off the wall area. The main demo does not.

## Tests
`npm test` runs `*.test.js`: sums, sample data and the web server. The screens have no automatic test in this repository, except `prototype/flow.check.js`, which you run by hand in a browser.
