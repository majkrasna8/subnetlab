// errors.ts: the one error type the subnetting library throws.
//
// Every error carries a short `code` as well as an English message.
// The UI shows a translated text based on the code (Step 6), so the
// library itself never has to know which language the user speaks.

export type SubnetErrorCode =
  | 'invalidAddress' // not a valid IPv4/IPv6 address
  | 'invalidPrefix' // prefix length out of range, e.g. /33
  | 'invalidMask' // subnet mask whose 1-bits are not contiguous
  | 'invalidCount' // number of subnets is not a positive whole number
  | 'tooManySubnets' // not enough host bits left to make that many subnets
  | 'invalidHosts' // host count in a VLSM request is not a positive whole number
  | 'notEnoughSpace' // VLSM requests don't fit into the parent network

export class SubnetError extends Error {
  readonly code: SubnetErrorCode

  constructor(code: SubnetErrorCode, message: string) {
    super(message)
    this.name = 'SubnetError'
    this.code = code
  }
}
