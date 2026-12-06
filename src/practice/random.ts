// random.ts: small helpers for random numbers.
//
// Every function takes an `rng` ("random number generator") argument:
// a function that returns a number in [0, 1), like Math.random.
// The app passes Math.random. Tests pass a *seeded* generator that
// always produces the same sequence, so a test sees the same "random"
// tasks every time it runs. That's what makes random code testable.

export type Rng = () => number

/** A whole number from min to max, both included. */
export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

/** One random element of a list. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]
}

/**
 * A seeded generator (the "mulberry32" algorithm). The same seed always
 * gives the same sequence. The exact math isn't important here; it just
 * mixes the bits of a counter thoroughly.
 */
export function seededRng(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
