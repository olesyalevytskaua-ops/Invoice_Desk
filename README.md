# Invoice desk

Invoicing for a freelancer who works across two countries.

**[Open the app](https://olesyalevytskaua-ops.github.io/Invoice_Desk/)** · [Case study](https://olesyalevytska.com/case-invoice-desk.html) · [Design system](DESIGN.md)

![Invoice desk on a desktop and on a phone: totals for Ukraine and the UK, and a payment with that day's exchange rate](docs/cover.png)

I get paid in dollars through my Ukrainian business. A UK business, with invoices in pounds, comes next. For every payment I need to know what it was worth in hryvnias on the day it arrived, how much tax that means, and what it comes to in pounds. I designed and built Invoice desk to answer that in one place.

The app opens with made-up clients and invoices, so you can look around straight away. Choose **Start with my own** to use it for real.

## See it move

<p align="center"><a href="docs/demo.mp4"><img src="docs/demo.gif" width="270" alt="An 18 second tour: a folded square opens into a phone, tiles for both countries rise from the screen, a payment is converted, tax dates fly out of the calendar"></a></p>

<p align="center"><a href="docs/demo.mp4">Watch with sound</a></p>

## Contents

1. [Design system](#design-system)
2. [How a change is made](#how-a-change-is-made)
3. [App structure](#app-structure)
4. [Project structure](#project-structure)
5. [What it does](#what-it-does)
6. [Design decisions](#design-decisions)
7. [Technical decisions](#technical-decisions)
8. [How tax is counted](#how-tax-is-counted)
9. [Run locally](#run-locally)

## Design system

Every screen is built from one design system. The full rules are in **[DESIGN.md](DESIGN.md)**, and the live version is in the app at `#design-system`.

![The five main colours and what each one means](docs/palette.svg)

- **One source.** All values live in [`design/tokens.json`](design/tokens.json). A script turns them into CSS, PDF colours and the tables in the docs.
- **A colour means one thing.** Palette colours are never used directly. Code uses roles, such as `business-ua` or `highlight`.
- **Tests guard it.** They fail on a raw colour, text size, corner, gap or duration, and on text that is hard to read in either theme.

### Text styles

<!-- type:start -->
| Style | Size / line | Weight | Where |
| --- | --- | --- | --- |
| `display` | 36px / 40px | 600 | The main sum on a tile. One per tile. |
| `title` | 28px / 32px | 600 | Screen title, and the smaller sums beside a display sum. |
| `heading` | 20px / 28px | 600 | Section and tile titles. |
| `body` | 17px / 24px | 500 | Everything people read or type. |
| `label` | 15px / 20px | 500 | Field labels and captions of numbers. |
| `caption` | 14px / 20px | 500 | Hints, badges, table heads, tabs. The smallest size there is. |
<!-- type:end -->

### Components

Button · Icon button · Chip · Badge · Business tag · Tile · Stat · Rows · Date row · Field · Fold · Sheet · Toast · Tab bar

## How a change is made

```
token  →  component  →  screen  →  test
```

1. **Token:** a value gets a name and a note on where it is used.
2. **Component:** the token is used in a component, with all its states.
3. **Screen:** the screen is put together from components, on a phone first.
4. **Test:** colours, readability, money, tax and dates are checked before anything goes live.

## App structure

Five places, and one path that an invoice follows through them.

![Map of the app: Invoices, Clients, Tax calendar, Summary and My details, and the path of an invoice from new to paid](docs/structure.png)

| Place | What people find there |
|---|---|
| **Invoices** | Totals for each country, the next tax date, the list with filters, Mark paid and Repeat |
| **Clients** | Repeat clients with their contact and address |
| **Tax calendar** | Every date for both countries, the tax due, reminders for the phone |
| **Summary** | Received, tax and what is left, by tax year, with a file for the accountant |
| **My details** | The two businesses, bank details, numbering, backup |

On a phone the tax calendar opens from the date at the top of Invoices.

## Project structure

```
design/tokens.json       every colour, text style, gap and corner
DESIGN.md                the rules: when to use what
scripts/tokens.mjs       turns the tokens into CSS, PDF colours and docs
src/
  styles/
    tokens.css           generated from the tokens
    components.css       how components look
    app.css              how screens are laid out
    paper.css            the invoice preview
  ui/
    kit.tsx              the components
    DesignSystem.tsx     the live reference page
    Invoice*.tsx, …      the screens
  lib/
    money.ts, tax.ts     sums, exchange rates and tax
    deadlines.ts         the tax calendar
    invoice.ts           numbering, status, repeating
    pdf.ts               the A4 invoice
    storage.ts           saving
  store.ts               app state and actions
tests/                   design system rules, money, tax, invoices
```

## What it does

- **Write an invoice next to a live A4 preview.** Pick a business and a client, add the work and the amount. The number and due date fill themselves in.
- **Download a print-ready PDF.** Invoices are in English. Ukrainian text and the ₴ sign work too.
- **Record a payment at that day's exchange rate.** See the income, the tax and the value in pounds before you save.
- **See each business on its own.** Received, tax, invoiced and unpaid, counted from the start of that country's tax year. Export the summary as CSV for an accountant.
- **See what is due and when.** One tax calendar for both countries, with the tax for each quarter already counted. Save the dates to your phone's calendar with a reminder a week before.
- **Repeat an invoice.** For the same work every month: same client, sum and terms, with a new number, new dates and the month in the text moved on.
- **Follow the status.** Draft, Sent, Overdue or Paid. Overdue is worked out from the due date.
- **Pick repeat clients from a list.**

Works on phone and desktop, in light and dark mode.

## Design decisions

- **Colour carries meaning.** Pale blue is Ukraine, pale green is the UK, and yellow marks the one number that matters: the tax or the total.
- **The short path comes first.** On a phone, the number, dates, discount and notes stay folded because they already have sensible defaults. The total and the main actions stay within thumb reach.
- **Problems are named.** If something is missing, **Mark as sent** says exactly what to add.
- **The PDF is mostly white,** with one thin strip in the business colour, so it prints with little ink.
- **The design system is part of the app.** Add `#design-system` to the address to see the tokens and components.

## Technical decisions

- **Sent invoices are locked.** They keep the names and addresses as they were on that day, even if a client's details change later.
- **A payment keeps its own exchange rate and tax percentages,** so changing a setting never rewrites past income.
- **Currencies are never added together** without a rate. Totals in different currencies are shown separately.
- **PDF fonts load only when needed.** Urbanist has no Cyrillic, so text that needs it is set in Manrope. An English invoice stays small.

## How tax is counted

| | Ukraine | UK |
|---|---|---|
| Tax year starts | 1 January | 6 April |
| Reported in | UAH | GBP |
| Rule | 5% single tax and 1% military levy, at the National Bank of Ukraine rate for the day of credit | Estimate: Income Tax and Class 4 National Insurance at 2026/27 rates |
| Main dates | Return 40 days after each quarter, tax 10 days later, ЄСВ by the 19th after each quarter | Return and payment by 31 January, second payment on account by 31 July |
| Not included | Social contribution (ЄСВ) | Expenses and other income |

These numbers help with planning. They are not tax advice.

## Built with

React · TypeScript · Vite · CSS · jsPDF · Vitest

## Run locally

```sh
npm ci
npm run dev
```

After changing `design/tokens.json`, run `npm run tokens`. Run the tests, then make a production build:

```sh
npm test
npm run build
```

## Your data

Everything is saved in your browser, with no account and no server. Clearing site data removes it, so download a backup from **My details** first. The app's data requests go only to the National Bank of Ukraine, for an exchange rate: a currency and a date, never an invoice.

## Limits

- The app does not send invoices. It gives you the PDF and an email text to copy.
- If the exchange rate does not load, enter it by hand.
- Each business is counted separately. Tax owed in one country on income from the other is not covered.

## Credits

Designed and built by [Olesya Levytska](https://olesyalevytska.com), with Claude as a coding partner. Fonts: Urbanist and Manrope.
