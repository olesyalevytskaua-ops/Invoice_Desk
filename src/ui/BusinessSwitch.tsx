import { COUNTRY } from '../lib/tax'
import type { Seller } from '../lib/types'
import { useStore } from '../store'

/** Moves between the two businesses on a screen that shows one at a time. */
export const BusinessSwitch = ({ page, id }: { page: 'summary' | 'details'; id: Seller['id'] }) =>
  <div className="chips" role="group" aria-label="Business">{useStore().data.sellers.map(s =>
    <a className="chip" key={s.id} href={`#${page}-${s.id}`} aria-current={s.id === id ? 'page' : undefined}>{COUNTRY[s.country].label}</a>)}</div>
