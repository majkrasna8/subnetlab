// Shared helper for the library tests.
import { expect } from 'vitest'
import { SubnetError, type SubnetErrorCode } from './errors'

/** Asserts that `fn` throws a SubnetError with the given code. */
export function expectSubnetError(fn: () => unknown, code: SubnetErrorCode): void {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(SubnetError)
    expect((error as SubnetError).code).toBe(code)
    return
  }
  throw new Error(`Expected a SubnetError with code "${code}", but nothing was thrown`)
}
