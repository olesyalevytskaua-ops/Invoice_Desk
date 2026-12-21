import type { Currency } from './types'

/** Official National Bank of Ukraine rate for one day. Documented at bank.gov.ua/en/open-data/api-dev */
export const nbuUrl = (c: Currency, day: string) => {
  const d = day.replace(/-/g, '')
  return `https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=${c}&date=${d}&json`
}
export const HMRC_URL = 'https://www.gov.uk/government/collections/exchange-rates-for-customs-and-vat'

export async function nbuRate(c: Currency, day: string): Promise<number> {
  if (c === 'UAH') return 1
  const res = await fetch(nbuUrl(c, day), { signal: AbortSignal.timeout(8000) })
  const row = (await res.json())?.[0]
  const rate = Number(row?.rate)
  if (!res.ok || !(rate > 0)) throw new Error('no rate')
  return rate
}
