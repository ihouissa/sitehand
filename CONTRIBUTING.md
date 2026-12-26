# How to help

You can help without code: tell us how you work, report a fault, improve a guide or translate. [Start a discussion](https://github.com/ihouissa/sitehand/discussions) or [open an issue](https://github.com/ihouissa/sitehand/issues/new/choose). The [README](README.md#build-it-with-us) lists good places to start, and we follow a short [code of conduct](CODE_OF_CONDUCT.md).

The rest of this page is for people who want to change the code.

## Set up
You need Node.js 22 or newer. There are no packages to install.

```bash
npm start     # opens the demo at http://localhost:4173
npm test      # checks the sums, the sample data and the small web server
```

If the port is busy: `PORT=4174 npm start`.

## How the code is arranged
| Path | What |
|---|---|
| `prototype/calc.js` | All sums. No screen code here |
| `prototype/data.js` | Sample data and price list |
| `prototype/store.js` | Saves in the browser |
| `prototype/app.js` | The screens |
| `prototype/sitehand.css` | Style that only Sitehand needs |
| `prototype/family/` | The shared look. Do not change it here |
| `prototype/painting/` | A separate example for one trade |
| `tools/serve.js` | The small web server |

More: [how it works](docs/how-it-works.md).

## Check a change
1. Run `npm test`. A change to a sum needs a test.
2. Follow the full path in a browser. `prototype/flow.check.js` does it for you: start the demo again in Settings, paste the file in the browser console, and read the last line. It says PASS or FAIL. It needs a microphone.
3. Look at the page on a computer and at 390 px wide, light and dark. Use it with the keyboard only.

## Rules
- Short, common words. Say what happened and what to do.
- Code does the sums. A person approves each price and message.
- It must work without AI.
- Do not add real prices, speeds or people. Examples are made up and say so.
- One main button on each screen. A state has an icon and a word.

## Propose a change
Open an issue first for anything large. Then send a pull request with what changes for the user, and what you checked. By sending it, you agree that it is under the MIT licence.
