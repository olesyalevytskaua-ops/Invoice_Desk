# Invoice desk design system

The rules every screen is built from. Read this before changing how anything looks.

**One source.** Values live in [`design/tokens.json`](design/tokens.json) and nowhere else. `npm run tokens` turns them into CSS for the app, colours for the PDF and the tables on this page. `npm test` fails if a screen uses a raw colour, text size, corner or gap.

**See it live.** Add `#design-system` to the app's address.

## Principles

1. **Clear before pretty.** One main number and one main button on a screen.
2. **A colour means one thing.** Blue is Ukraine. Green is the UK. Yellow is the number that matters. Black is what you can press.
3. **Nothing extra.** No shadows, gradients or decoration. Tiles are separated by space, not by lines.
4. **Thumb first.** Designed at 390 px wide, then stretched. The main actions sit at the bottom.

## Colour

### Rules

- Code uses **roles**, never the palette. Write `highlight`, not `vanilla`.
- **Highlight stands on the page, a white tile or paper. Never inside a blue or green tile:** next to them the same yellow looks like a different colour.
- **One highlight per group:** the tax, or the Total on an invoice.
- **A status never uses a business colour.** Statuses differ by outline, fill and words, so they also work in black and white.
- Business and highlight tiles look the same in the light and dark themes and always carry dark text.
- Text is at least 4.5:1 on its background and field borders at least 3:1, in both themes. This is tested.

### Roles

<!-- roles:start -->
| Role | Light | Dark | Where |
| --- | --- | --- | --- |
| `page` | ghost-white | night-900 | Background of every screen. |
| `surface` | white | eerie-black | Plain tiles, fields, sheets, bottom bars. |
| `subtle` | grey-100 | night-700 | Quiet fill: hover, disabled field, Paid badge. |
| `text` | eerie-black | ghost-white | Main text and icons on page, surface and subtle. |
| `text-muted` | grey-700 | grey-400 | Labels, hints and dates on page, surface and subtle. |
| `divider` | grey-200 | night-600 | 1 px lines between rows. Decoration only. |
| `control-border` | grey-500 | same | Border of anything a person can fill in or choose. |
| `action` | eerie-black | ghost-white | Fill of the main button, icon button and chosen chip. |
| `action-hover` | grey-800 | grey-200 | The main button under a pointer. |
| `on-action` | white | eerie-black | Text and icons on action. |
| `business-ua` | alice-blue | same | Ukraine, and nothing else. Same in both themes. |
| `business-uk` | honeydew | same | The UK, and nothing else. Same in both themes. |
| `highlight` | vanilla | same | The one number that matters on a screen. Only on page, surface or a white invoice, never inside a business tile. |
| `on-tile` | eerie-black | same | Text on business-ua, business-uk and highlight. Same in both themes. |
| `on-tile-muted` | grey-700 | same | Muted text on those three tiles. Same in both themes. |
| `danger` | red-700 | red-300 | Overdue, delete, wrong input. |
| `danger-surface` | red-100 | red-900 | Fill of the Overdue badge. Text on it is danger. |
| `scrim` | `#21212199` | `#000000b3` | Behind an open sheet. |
<!-- roles:end -->

### Palette

The first five come from the visual reference. The rest are neutrals and one red, added so the interface can show borders, muted text and errors.

<!-- palette:start -->
| Colour | Value | Used for |
| --- | --- | --- |
| alice-blue | `#d8dfe9` | From the reference. Use business-ua in code. |
| honeydew | `#cfdeca` | From the reference. Use business-uk in code. |
| vanilla | `#eff0a3` | From the reference. Use highlight in code. |
| eerie-black | `#212121` | From the reference. Text and actions. |
| ghost-white | `#f6f5fa` | From the reference. Page background. |
| white | `#ffffff` | Tiles and fields. |
| grey-100 | `#ecebf2` | Quiet fill. |
| grey-200 | `#dfdfe6` | Dividers. |
| grey-400 | `#a9abb2` | Muted text at night. |
| grey-500 | `#7d8087` | Field borders. |
| grey-700 | `#55585e` | Muted text. |
| grey-800 | `#3f4044` | Hover of a black button. |
| night-600 | `#3a3a3d` | Dividers at night. |
| night-700 | `#2b2b2d` | Quiet fill at night. |
| night-900 | `#151515` | Page at night. |
| red-100 | `#f8dcd7` | Overdue fill. |
| red-300 | `#ff9f94` | Danger text at night. |
| red-700 | `#9b231a` | Danger text. |
| red-900 | `#4d2320` | Overdue fill at night. |
<!-- palette:end -->

## Text

Urbanist in two weights. Urbanist has no Cyrillic and no ₴, so those fall back to Manrope.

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

## Spacing, corners and sizes

Steps of 4. If a gap is not in this table, pick the nearest one.

<!-- space:start -->
| Token | Value | Where |
| --- | --- | --- |
| `space-1` | 4px | Icon to its word, a sum to its caption. |
| `space-2` | 8px | Between chips, buttons and tiles in a group. |
| `space-3` | 12px | Between fields. Row padding. |
| `space-4` | 16px | Row padding inside controls. |
| `space-5` | 20px | Tile padding. |
| `space-6` | 24px | Screen edge on a phone. Between a title and its content. |
| `space-8` | 32px | Between sections. |
| `space-10` | 40px | Between columns. |
| `space-16` | 64px | Bottom of a page. |
| `radius-control` | 16px | Fields, toast, rows that can be chosen. |
| `radius-tile` | 24px | Tiles, sheets, the invoice preview. |
| `radius-pill` | 999px | Buttons, icon buttons, chips, badges, the Total. |
| `size-control` | 48px | Buttons and fields. |
| `size-touch` | 44px | Chips and icon buttons. Nothing people tap is smaller. |
| `size-page` | 1160px | Widest content. |
| `size-form` | 780px | Widest single form. |
| `line-divider` | 1px | Between rows. |
| `line-control` | 1.5px | Around fields, chips and secondary buttons. |
| `line-focus` | 3px | Focus ring, 2 px away from the control. |
<!-- space:end -->

## Motion

Motion says where something came from and where it went. It never makes a person wait: buttons work while a screen is still arriving.

<!-- motion:start -->
| Token | Value | Where |
| --- | --- | --- |
| `dur-fast` | 120ms | Colour of a button, the arrow of a fold, the step between tiles that arrive together. |
| `dur-base` | 240ms | Leaving: a sheet or a toast goes away. |
| `dur-slow` | 400ms | Arriving: a screen, a tile, a sheet, a toast. |
| `ease` | cubic-bezier(.2,.8,.2,1) | Everything that arrives. Quick start, soft stop. Leaving takes the same path back at an even pace. |
<!-- motion:end -->

- **Screens:** an invoice comes from the right, the way back from the left, other places from below. Tiles arrive one after another.
- **Sheet:** rises from the bottom on a phone, grows slightly in the centre on a wide screen. It leaves by the same path, faster.
- **Toast:** rises in, sinks out.
- **Badge:** pops only when the status changes in front of the person.
- Only opacity and transform move. Sums never count up: a number is right from the first moment.
- With reduced motion on, everything appears at once.

## Components

| Need | Use | Not |
|---|---|---|
| The main action | Button, primary | Two primary buttons side by side |
| Go to another screen from a tile | Icon button | An underlined "More" |
| Filter or switch a view | Chip | A button |
| Say how an invoice is doing | Badge | A business colour |
| Say which business | Business tag, or the tone of a tile | A badge |
| A number with a caption | Stat in a tile | Bold text in a paragraph |
| A day by which something must be done | Date row | A badge or a tile for each date |
| Names with values | Rows | A table with two columns |

### Button

A pill, 48 px high. Its look says how important it is.

- **Primary:** black. One on a screen, always on the right.
- **Secondary:** white with a border. Everything else that changes something.
- **Quiet:** text only. Small actions inside a tile or a row.
- **Danger:** red text only. Deletes something, and an Undo always follows.

States: hover, pressed (moves down 1 px and shrinks to 97%), focus ring, disabled (45%). While it works, the label says what is happening: "Making PDF". Labels start with a verb: "Save payment", not "OK".

### IconButton

A black circle, 44 px, with one 20 px icon. Used to open what a tile is about and to go back. It always has a name for screen readers.

### Chip

An outlined pill, 44 px high. The chosen one is black. Used for filters, for switching between Edit and Preview, and for choosing a business. On a phone a long row of chips scrolls sideways.

### Badge

The status of an invoice, in words: Draft has a dashed outline, Sent a solid one, Paid a grey fill and a tick, Overdue a red fill. It is never clickable.

### BusinessTag

A small pill in the business colour with the name of the country. It says which business and nothing about status.

### Tile

A block with 24 px corners and no border. Four tones: plain (white), ua, uk and highlight. Padding is 20 px. Tiles do not go inside tiles.

### Stat

A caption above, a number below, and a note under it if needed. The size is display for the one main sum and title for the others.

### Rows

Names on the left, values on the right, aligned by the text line. The value that matters is semibold.

### DateRow

A deadline. The day sits on its business colour, then what to do with a note under it, then the sum when the app knows it. On a phone the sum goes under the note. If the day is on a weekend, the note names the Friday before.

### Field

A label above, a 48 px white field with a grey border, a hint below. The border turns black under a pointer and red when the value cannot be read. A locked field is grey with no border. Numbers accept both 1,250.50 and 1 250,50.

### Fold

A section that opens and closes. On a phone it starts closed and shows what is already filled in, so a new invoice takes only a client, the work and a sum.

### Sheet

A dialog. It rises from the bottom on a phone and stands in the centre on a wide screen. Escape and Cancel send it back the way it came. Cancel is on the left, the primary button on the right.

### Toast

A short black message after an action, with Undo when it can be undone. It stays for 8 seconds with Undo and 4 without.

### TabBar

Four places and New in the middle, only on a phone. Inside an invoice an action bar with the total takes its place.

## The invoice PDF

White paper, so it prints with little ink. One thin strip shows the business, and the Total sits on highlight. Body text is 11 pt. The preview on screen is a copy of the PDF: change `src/lib/pdf.ts` and `src/ui/Paper.tsx` together.

## Words

- Say what happened and what to do: "The exchange rate is missing", then "Add the rate".
- Sentence case everywhere. No capitals for emphasis.
- Dates as 21 Dec 2026. Sums always with a currency sign and two decimals.

## Changing the system

1. Change or add the value in `design/tokens.json`, with a note on where it is used.
2. Run `npm run tokens`.
3. Use it in a component in `src/styles/components.css`, never straight in a screen.
4. Show the component on the `#design-system` page and describe it here.
5. Run `npm test`.
