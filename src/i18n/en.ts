// en.ts: every English text shown in the app, in one place.
//
// Keys are grouped with a prefix: "q." for questions, "step." for
// explanation steps, and so on. Words in {braces} are placeholders that
// t() fills in, e.g. t('q.network', { address: '10.0.0.5', prefix: 8 }).
//
// Step 6 adds sl.ts with the same keys in Slovenian.

export const en = {
  // App shell
  'app.title': 'SubnetLab',
  'nav.practice': 'Practice',
  'nav.calculator': 'Calculator',

  // Calculator page
  'calc.inputLabel': 'IPv4 or IPv6 address with prefix',
  'calc.inputHint': 'Examples: 192.168.10.77/26 · 10.0.0.1 255.255.0.0 · 2001:db8::1/64',
  'calc.results': 'Results',
  'calc.binary': 'Binary breakdown',
  'calc.address': 'Address',
  'calc.prefix': 'Prefix',
  'calc.bits': '{network} network bits + {host} host bits',
  'calc.mask': 'Subnet mask',
  'calc.wildcard': 'Wildcard mask',
  'calc.network': 'Network address',
  'calc.broadcast': 'Broadcast address',
  'calc.firstHost': 'First usable host',
  'calc.lastHost': 'Last usable host',
  'calc.totalAddresses': 'Total addresses',
  'calc.usableHosts': 'Usable hosts',
  'calc.power': '2^{exp} = {value}',
  'calc.note31': '/31 is a point-to-point link (RFC 3021): both addresses are usable, there is no network or broadcast address.',
  'calc.note32': '/32 is a single host: network, broadcast and host are the same address.',
  'calc.binaryNetwork': 'Network address = address AND mask',
  'calc.binaryBroadcast': 'Broadcast address = network OR wildcard',
  'calc.binaryHosts': 'Usable hosts lie between the network and broadcast addresses',
  'calc.compressed': 'Compressed',
  'calc.expanded': 'Expanded',
  'calc.firstAddress': 'First address',
  'calc.lastAddress': 'Last address',
  'calc.subnets64': '/64 subnets',
  'calc.first64': 'First /64 subnets',
  'calc.v6BinaryHint': 'Blue bits belong to the prefix and are kept in the network address; orange bits become 0.',

  // Calculator: splitting
  'calc.split': 'Split this network',
  'calc.mode.equal': 'Equal subnets',
  'calc.mode.vlsm': 'VLSM',
  'calc.count': 'Number of subnets',
  'calc.splitSummary':
    'Borrow {bits} bit(s): {count} subnets of /{prefix}, each with {size} addresses ({usable} usable hosts).',
  'calc.tableLimited': 'Showing the first {shown} of {total} subnets.',
  'calc.vlsmInput': 'Hosts needed, separated by commas. Names are optional: Sales=50, IT=20',
  'calc.vlsmFree': '{free} addresses of the network are still free.',
  'calc.col.n': '#',
  'calc.col.name': 'Name',
  'calc.col.hostsNeeded': 'Hosts needed',
  'calc.col.subnet': 'Subnet',
  'calc.col.range': 'Usable range',
  'calc.col.broadcast': 'Broadcast',
  'calc.col.usable': 'Usable',
  'calc.col.unused': 'Unused',

  // Errors from the library (SubnetError codes)
  'error.invalidAddress': "That isn't a valid IPv4 or IPv6 address.",
  'error.invalidPrefix': 'The prefix is missing or invalid. Add one, e.g. /24 for IPv4 or /64 for IPv6.',
  'error.invalidMask': "That subnet mask isn't valid: its 1-bits must be contiguous, e.g. 255.255.255.0.",
  'error.invalidCount': 'Enter a whole number of subnets from 1 to 65536.',
  'error.tooManySubnets': "This network doesn't have enough host bits for that many subnets.",
  'error.invalidHosts': 'Every host count must be a whole number of at least 1.',
  'error.notEnoughSpace': "The requested subnets don't fit into this network.",

  // Practice page
  'practice.level': 'Difficulty',
  'level.easy': 'Easy',
  'level.medium': 'Medium',
  'level.hard': 'Hard',
  'practice.answerLabel': 'Your answer',
  'practice.check': 'Check',
  'practice.next': 'Next task',
  'practice.correct': 'Correct!',
  'practice.wrong': 'Not quite.',
  'practice.correctAnswerIs': 'The correct answer is {answer}.',
  'practice.unreadable': "I couldn't read that answer. Please enter {format}.",
  'practice.hint.notShortest': "That's the right address, but not in its shortest form.",
  'practice.hint.notFull': "That's the right address, but not written out in full.",
  'practice.showExplanation': 'Show the solution',
  'practice.hideExplanation': 'Hide the solution',
  'practice.explanation': 'Step by step',

  'practice.points': '+{points}',
  'practice.streakLost': 'Your streak ended at {streak}.',

  // Score and streak
  'progress.title': 'Your progress',
  'progress.score': 'Score',
  'progress.streak': 'Streak',
  'progress.best': 'Best streak',
  'progress.accuracy': 'Accuracy',
  'progress.accuracyDetail': '{correct} of {attempts} correct',
  'progress.reset': 'Reset progress',
  'progress.resetConfirm': 'Reset your score, streaks and accuracy? This cannot be undone.',

  // Expected answer formats (used in the placeholder and the "unreadable" message)
  'format.ipv4': 'an IPv4 address, e.g. 192.168.1.0',
  'format.number': 'a whole number, e.g. 62',
  'format.ipv4Cidr': 'an address with a prefix, e.g. 10.0.0.0/24',
  'format.ipv6Network': 'an IPv6 address, e.g. 2001:db8:abcd::/48',
  'format.ipv6Compressed': 'a compressed IPv6 address, e.g. 2001:db8::1',
  'format.ipv6Full': 'a full IPv6 address, e.g. 2001:0db8:0000:…',

  // Questions
  'q.network': 'What is the network address of {address}/{prefix}?',
  'q.broadcast': 'What is the broadcast address of {address}/{prefix}?',
  'q.firstHost': 'What is the first usable host address of {address}/{prefix}?',
  'q.lastHost': 'What is the last usable host address of {address}/{prefix}?',
  'q.usableHosts': 'How many usable host addresses are in the subnet of {address}/{prefix}?',
  'q.mask': 'What is the subnet mask of {address}/{prefix}?',
  'q.wildcard': 'What is the wildcard mask of {address}/{prefix}?',
  'q.split':
    'The network {network}/{prefix} is split into {count} equal subnets, borrowing as few bits as possible. What is subnet #{n}? Answer with its prefix, e.g. 10.0.0.0/24.',
  'q.vlsm':
    'Divide {network}/{prefix} with VLSM, largest network first, starting at the beginning of the range. Hosts needed: {list}. Which subnet does {target} get? Answer with its prefix, e.g. 10.0.0.0/24.',
  'q.v6Network': 'What is the network prefix of {address}/{prefix}?',
  'q.v6Compress': 'Write {address} in its shortest form.',
  'q.v6Expand': 'Write {address} in full: all 8 groups with 4 digits each.',

  // Labels for binary lines
  'bin.address': 'address',
  'bin.mask': 'mask',
  'bin.wildcard': 'wildcard',
  'bin.network': 'network',
  'bin.broadcast': 'broadcast',
  'bin.subnet': 'subnet',
  'bin.firstHost': 'first host',
  'bin.lastHost': 'last host',
  'bin.group': 'group {n}',
  'bin.groupBefore': 'group',
  'bin.groupAfter': 'result',
  'bin.legendNetwork': 'network bits',
  'bin.legendHost': 'host bits',

  // Explanation steps
  'step.prefixSplit':
    '/{prefix} means the first {prefix} bits are the network part and the remaining {hostBits} bits are the host part.',
  'step.andMask':
    'Write the address and the mask in binary and combine them bit by bit with AND (1 AND 1 = 1, everything else = 0). Network bits are kept; every host bit becomes 0. That gives the network address.',
  'step.orWildcard':
    'The wildcard {wildcard} is the mask with every bit flipped. Combine the network address with it using OR (0 OR 0 = 0, everything else = 1): every host bit becomes 1. That gives the broadcast address.',
  'step.octetBoundary':
    'Shortcut: /{prefix} is a multiple of 8, so the first {keep} octet(s) are copied unchanged. The remaining octets are 0 in the network address and 255 in the broadcast address.',
  'step.blockShortcut':
    'Shortcut without binary: the prefix ends in octet {octet}, where the mask is {maskOctet}. Block size = 256 − {maskOctet} = {block}, so subnets start at multiples of {block}. The value {value} lies in the block {start}–{end}: the network has {start} in that octet, the broadcast has {end}. Octets after it are 0 (network) or 255 (broadcast).',
  'step.plusOne': 'The first usable host is the network address + 1: {network} + 1 = {result}.',
  'step.minusOne': 'The last usable host is the broadcast address − 1: {broadcast} − 1 = {result}.',
  'step.hostCount':
    'With {hostBits} host bits there are 2^{hostBits} = {total} addresses. Subtract 2 (the network and broadcast addresses): {total} − 2 = {usable} usable hosts.',
  'step.maskFromPrefix':
    'The mask has {prefix} ones followed by {hostBits} zeros. Convert each group of 8 bits to decimal.',
  'step.invertMask':
    'The wildcard mask is the mask with every bit flipped (1 → 0, 0 → 1). Quick check: each octet is 255 minus the mask octet.',
  'step.borrowBits': '{count} subnets need {bits} borrowed bits, because 2^{bits} = {power} is the first power of 2 that is ≥ {count}.',
  'step.newPrefix': 'The new prefix is /{old} + {bits} = /{new}.',
  'step.blockSize': 'Each subnet has {hostBits} host bits, so 2^{hostBits} = {size} addresses.',
  'step.nthSubnet':
    'Subnet #1 starts at {network}. Subnet #{n} starts {before} × {size} = {offset} addresses later: {subnet}. In binary, only the borrowed subnet bits change.',
  'step.vlsmSort': 'Sort the networks from the most hosts to the fewest: {order}.',
  'step.vlsmPlace':
    '{name} needs {hosts} hosts. The smallest block with at least {hosts} + 2 addresses has {size} addresses (/{prefix}). The next free address is {network}, so {name} gets {network}/{prefix}.',
  'step.v6Expand': 'First write the address in full, so every group has 4 hex digits (16 bits): {expanded}',
  'step.v6PrefixWhole':
    '/{prefix} is exactly {groups} groups of 16 bits. Keep the first {groups} groups and set all the others to 0.',
  'step.v6PrefixInGroup':
    '/{prefix} is {whole} whole groups (16 bits each) plus {keep} bits of group {group}. Keep the first {keep} bits of group {group} and set its other bits to 0: {before} → {after}. All groups after it become 0.',
  'step.v6DropZeros': 'Remove the leading zeros in every group (a group of only zeros becomes 0): {result}',
  'step.v6DoubleColon':
    'Replace the longest run of 0 groups ({length} groups, groups {from}–{to}) with "::". If two runs are equally long, use the first one. "::" may be used only once: {result}',
  'step.v6NoDoubleColon': 'There is no run of two or more 0 groups, so "::" is not used.',
  'step.v6CountGroups':
    '{written} groups are written, so "::" stands for 8 − {written} = {missing} groups of zeros: {result}',
  'step.v6Pad': 'Pad every group with leading zeros to 4 digits: {result}',
  'step.answer': 'Answer: {answer}',
}

/** All valid message keys, e.g. 'q.network'. TypeScript catches typos in keys. */
export type MessageKey = keyof typeof en
