const paths = {
  invoices: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  clients: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6.500 8-6.500s8 2.500 8 6.500',
  summary: 'M4 20h16M7 16v-5M12 16V5M17 16V9',
  details: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5',
  calendar: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5',
  arrow: 'M7 17 17 7M8 7h9v9',
  back: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 13l4 4L19 7',
  down: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
}
export const Icon = ({ name }: { name: keyof typeof paths }) =>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
