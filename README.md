# Invoice desk

Invoicing for a freelancer who runs two businesses in two countries.

I get paid in dollars through my Ukrainian business and invoice in pounds from a UK one. For every payment I need to know what it was worth in hryvnias on the day it arrived, how much tax that means, and what it comes to in pounds. I designed and built Invoice desk to answer that in one place.

The app opens with made-up clients and invoices, so you can look around straight away. Choose **Start with my own** to use it for real.

## What it does

- **Write an invoice next to a live A4 preview.** Pick a business and a client, add the work and the amount. The number and due date fill themselves in.
- **Download a print-ready PDF.** Invoices are in English. Ukrainian text and the ₴ sign work too.
- **Record a payment at that day's exchange rate.** See the income, the tax and the value in pounds before you save.
- **See each business on its own.** Received, tax, invoiced and unpaid, counted from the start of that country's tax year. Export the summary as CSV for an accountant.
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
| Not included | Social contribution (ЄСВ) | Expenses and other income |

These numbers help with planning. They are not tax advice.

## Built with

React · TypeScript · Vite · CSS · jsPDF · Vitest

## Run locally

```sh
npm ci
npm run dev
```

Run the tests, then make a production build:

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
