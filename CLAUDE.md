# Working on Invoice desk

- Read `DESIGN.md` before changing anything people see. Build from the components listed there. If something is missing, add it to the system first, then use it.
- Values live in `design/tokens.json`. After changing it run `npm run tokens`. Never edit generated files: `src/styles/tokens.css`, `src/lib/tokens.ts`, `docs/palette.svg`, and the marked tables in `DESIGN.md` and `README.md`.
- `src/styles/components.css` holds looks. `src/styles/app.css` holds layout only.
- Check every screen at 390 px first, then wide, in light and dark.
- Money is whole pence, cents or kopecks. Never add two currencies together without a rate.
- `src/lib/pdf.ts` and `src/ui/Paper.tsx` show the same page. Change them together.
- Before finishing run `npm test` and `npm run build`.
