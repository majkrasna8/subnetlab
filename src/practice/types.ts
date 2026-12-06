// types.ts: the shapes of the data used by the Practice page.

export type Level = 'easy' | 'medium' | 'hard'

/** Every kind of question the generator can ask. */
export type TaskKind =
  // IPv4, one subnet (easy and medium)
  | 'network'
  | 'broadcast'
  | 'firstHost'
  | 'lastHost'
  | 'usableHosts'
  | 'mask'
  | 'wildcard'
  // hard
  | 'split'
  | 'vlsm'
  | 'v6Network'
  | 'v6Compress'
  | 'v6Expand'

/** How an answer must be read and compared (see check.ts). */
export type AnswerKind =
  | 'ipv4' // any IPv4 address, compared as a number
  | 'number' // a whole number
  | 'ipv4Cidr' // address/prefix, both must match
  | 'ipv6Network' // IPv6 address in any notation, optional /prefix
  | 'ipv6Compressed' // must be exactly the shortest form
  | 'ipv6Full' // must be exactly the full form

/** Values that get filled into a text template, e.g. {prefix} -> 26. */
export type Params = Record<string, string | number>

/**
 * One line of a binary calculation, e.g.
 *   address   11000000.10101000.00001010.01001101   192.168.10.77
 * Bits before `prefix` are drawn as network bits, the rest as host bits.
 * Used by the Practice explanations and by the Calculator.
 */
export interface BinaryLine {
  label:
    | 'address'
    | 'mask'
    | 'wildcard'
    | 'network'
    | 'broadcast'
    | 'subnet'
    | 'firstHost'
    | 'lastHost'
    | 'group' // "group {n}", with labelParams { n }
    | 'groupBefore'
    | 'groupAfter'
  labelParams?: Params // values for the label text, e.g. { n: 3 }
  op?: 'AND' | 'OR' // operator written in front of the line
  result?: boolean // draw a rule above it: this line is the result
  bits: string // binary digits, may contain '.' or ':' separators
  value: string // the same value in normal notation
  prefix?: number // how many leading bits to highlight as network bits
}

/** Every kind of explanation step. Each has a text template in the i18n dictionary. */
export type StepKey =
  | 'prefixSplit'
  | 'andMask'
  | 'orWildcard'
  | 'octetBoundary'
  | 'blockShortcut'
  | 'plusOne'
  | 'minusOne'
  | 'hostCount'
  | 'maskFromPrefix'
  | 'invertMask'
  | 'borrowBits'
  | 'newPrefix'
  | 'blockSize'
  | 'nthSubnet'
  | 'vlsmSort'
  | 'vlsmPlace'
  | 'v6Expand'
  | 'v6PrefixWhole'
  | 'v6PrefixInGroup'
  | 'v6DropZeros'
  | 'v6DoubleColon'
  | 'v6NoDoubleColon'
  | 'v6CountGroups'
  | 'v6Pad'
  | 'answer'

/** One step of an explanation: which text to show, its values, and optional binary lines. */
export interface Step {
  key: StepKey
  params?: Params
  lines?: BinaryLine[]
}

export interface Task {
  id: number // unique, used as a React key
  level: Level
  kind: TaskKind
  question: Params // values for the question text of this kind
  answerKind: AnswerKind
  answer: string // the correct answer, nicely written
  steps: Step[] // the worked solution
}
