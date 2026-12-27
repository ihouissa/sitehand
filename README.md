<p align="center"><img src="docs/brand/sitehand.svg" width="112" height="112" alt="Sitehand icon: a hand on a purple tile"></p>

<h1 align="center">Sitehand</h1>

<p align="center"><b>Do the work. Let Sitehand hold the paper.</b></p>

<p align="center">Walk through the job and record it. Turn what you saw into a clear quote, run the work, and send the invoice. For any trade, for homeowners and for main contractors.</p>

<p align="center">
  <img alt="status: early demo" src="https://img.shields.io/badge/status-early%20demo-6b4bd6?style=flat-square">
  <img alt="runs in: your browser" src="https://img.shields.io/badge/runs%20in-your%20browser-6b4bd6?style=flat-square">
  <img alt="install: nothing" src="https://img.shields.io/badge/install-nothing-6b4bd6?style=flat-square">
  <img alt="account: not needed" src="https://img.shields.io/badge/account-not%20needed-6b4bd6?style=flat-square">
  <img alt="licence: MIT" src="https://img.shields.io/badge/licence-MIT-6b4bd6?style=flat-square">
</p>

<p align="center"><a href="https://github.com/ihouissa/all-hands-build"><img src="docs/brand/allhandsbuild.svg" width="18" height="18" align="center" alt=""></a> Part of <a href="https://github.com/ihouissa/all-hands-build"><b>All Hands Build</b></a>: open-source construction software, built together.</p>

<p align="center"><a href="#a-tour">A tour</a> · <a href="#start-it">Start it</a> · <a href="#build-it-with-us">Build it with us</a> · <a href="#what-it-cannot-do-yet">Limits</a> · <a href="#read-more">Guides</a></p>

<p align="center"><img src="docs/pictures/today.png" alt="The Today page: money, what needs you, open jobs and the week"></p>

<p align="center"><sub><b>Today:</b> the money, what needs you, the open jobs and the week.</sub></p>

> [!NOTE]
> **Sitehand is for everybody who works with their hands and does the paperwork at night.** Painters, plumbers, tilers, electricians, builders. You do not need to write code to help. [Come and say hello](https://github.com/ihouissa/sitehand/discussions).

## What it does
- **Records a visit:** talk, film, take photos, add files and notes, room by room.
- **Takes notes from the site:** open a file with notes and photos from [Barrow](https://github.com/ihouissa/barrow), and turn each one into a line of a quote.
- **Forgets nothing:** each point goes in the quote, is marked "not included", becomes a question for the client, or needs no work. The quote cannot go out before that.
- **Makes the quote** from your own price list, for any trade. The client can add extras and accept with their name.
- **Runs the job:** work list, visits, hours, costs, and changes with the name of the person who said yes.
- **Makes invoices** for homeowners: deposit, part and final.
- **Makes monthly claims** for main contractors: work done, changes, and money kept back.
- **Shows what each hour earned** when the job is finished.

## A tour

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/pictures/points.png" alt="Forget nothing"><br><b>Forget nothing.</b> Each thing you said on the visit gets an answer before the quote goes out.</td>
    <td width="50%" valign="top"><img src="docs/pictures/quote.png" alt="Make the quote"><br><b>Make the quote.</b> From your own price list, line by line.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/pictures/client-page.png" alt="What the client sees"><br><b>What the client sees.</b> A clear page, with a place to accept.</td>
    <td width="50%" valign="top"><img src="docs/pictures/claim.png" alt="Claim each month"><br><b>Claim each month.</b> For main contractors: work done, changes, and money kept back.</td>
  </tr>
</table>

Everything in the pictures is made up: people, companies, sites and prices.

## Status: an early demo
You can click through the full path with made-up clients and jobs. **Do not run a business on it yet.**

- What you add stays in your browser, on your computer. If you clear the browser data, it is gone.
- There is no server, no sign-in and no sharing between people or devices.
- "Send" only changes a label. No email, message or payment leaves the page.
- No AI is connected. The suggestions in the sample walk-through were written by hand.

## Start it
You need [Node.js](https://nodejs.org) 22 or newer. There is nothing to install.

```bash
npm start
```

Open http://localhost:4173. Then:

1. Press **Hana Walker: Bathroom and hallway** on the Today page.
2. One photo has no points: press **No points in it**. Then deal with each point. The first one is ready: press **Add to quote**.
3. Press **Open the quote**, read it, and send it. Then open the client's page and accept.

To begin again with fresh sample data: **Settings**, **Start the demo again**.

## Build it with us
Sitehand is free and open source, and it is at an early stage. It gets better with help from people who run or work in a small trade business. **You do not need to write code.**

- **Tell us how you work.** [Share an idea](https://github.com/ihouissa/sitehand/issues/new/choose), or talk about it in [Discussions](https://github.com/ihouissa/sitehand/discussions).
- **Report what goes wrong.** A short [bug report](https://github.com/ihouissa/sitehand/issues/new/choose) with a picture is a real help.
- **Improve the words.** Clearer guides and translations are as welcome as code.
- **Write code.** [CONTRIBUTING.md](CONTRIBUTING.md) shows how to set up, test and propose a change.

Good places to start:

- Tell us **how you quote in your trade**, and what is missing here.
- Add an example price list for another trade, with made-up prices.
- Help to design safe storage, so that a team can share its jobs.

New here, or not sure? Ask. Simple questions are welcome, and we follow a short [code of conduct](CODE_OF_CONDUCT.md).

## What it cannot do yet
- Keep your data safe, share it, or work without this small web server.
- Turn speech into words.
- Take card payments, or link to accounting software.
- Make a legal payment claim. **The sums are arithmetic, not legal advice.** Read [Get paid](docs/get-paid.md) first.
- Give you real prices. **Every price, speed and wage is a made-up example.** Use your own.

## Read more
| Page | What |
|---|---|
| [Record a visit](docs/record-a-visit.md) | Recordings and points |
| [Make a quote](docs/make-a-quote.md) | Lines, extras, the client's page |
| [Run a job](docs/run-a-job.md) | Visits, hours, costs, changes |
| [Get paid](docs/get-paid.md) | Invoices and monthly claims |
| [Settings and price list](docs/settings.md) | Your rates, units, a new trade |
| [How it works](docs/how-it-works.md) | For people who change the code |

## All Hands Build

[All Hands Build](https://github.com/ihouissa/all-hands-build) is a family of six open-source apps for people who build things. They share one look, and each works alone.

<table>
  <tr>
    <td width="33%" align="center" valign="top"><img src="docs/brand/unclash.svg" width="56" height="56" alt=""><br><a href="https://github.com/ihouissa/unclash"><b>Unclash</b></a><br>Finds where the trades of a building clash, and helps you decide what to do</td>
    <td width="33%" align="center" valign="top"><img src="docs/brand/barrow.svg" width="56" height="56" alt=""><br><a href="https://github.com/ihouissa/barrow"><b>Barrow</b></a><br>Notes, issues, news and chat for a building site</td>
    <td width="33%" align="center" valign="top"><img src="docs/brand/yardwright.svg" width="56" height="56" alt=""><br><a href="https://github.com/ihouissa/yardwright"><b>Yardwright</b></a><br>Plans the work of a boatyard</td>
  </tr>
  <tr>
    <td width="33%" align="center" valign="top"><img src="docs/brand/vouch.svg" width="56" height="56" alt=""><br><a href="https://github.com/ihouissa/vouch"><b>Vouch</b></a><br>Shows what a building change does to drawings, quantities, cost and dates</td>
    <td width="33%" align="center" valign="top"><img src="docs/brand/sitehand.svg" width="56" height="56" alt=""><br><b>Sitehand</b><br>From the first visit to the last payment, for small trade businesses</td>
    <td width="33%" align="center" valign="top"><img src="docs/brand/goodrepair.svg" width="56" height="56" alt=""><br><a href="https://github.com/ihouissa/goodrepair"><b>Goodrepair</b></a><br>Every room, its condition and its history, in one place</td>
  </tr>
</table>

## Help, licence and credits
- To help: [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem: [SECURITY.md](SECURITY.md).
- Licence: [MIT](LICENSE).
- Fonts, icons and photos have their own licences: [LICENCES.md](LICENCES.md).

Started by [Ibrahim Houissa](https://github.com/ihouissa). Everybody who helps is welcome.
