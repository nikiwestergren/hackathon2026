/**
 * Bridge between the loaded dataset and the rest of the app. Everything else imports its data from here.
 * Must be imported only AFTER setDataset() has run (main.tsx loads the app with a dynamic import for that reason).
 */
import { getDataset } from './store'
import { CATS, type Cat } from './contract'
export { CATS }
export type { Cat }

export const DS = getDataset()
export const START = DS.start
export const HOUR = 3_600_000
export const hi = (y: number, m0: number, d: number, h = 0) => Math.round((Date.UTC(y, m0, d, h) - START) / HOUR)
/** "Now": the first hour without consumption data. */
export const NOW = DS.n
export const END = DS.total.length
export const TODAY0 = NOW - new Date(START + NOW * HOUR).getUTCHours()

export interface Series { cat: Record<Cat, Float32Array>; total: Float32Array; price: Float32Array; temp: Float32Array }
export const S: Series = { cat: DS.cat, total: DS.total, price: DS.price, temp: DS.temp }
