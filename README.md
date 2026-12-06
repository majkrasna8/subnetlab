# SubnetLab

A web app for learning IPv4 and IPv6 subnetting: practise with random tasks,
check your answers, and see step-by-step explanations in binary.
The interface is available in Slovenian and English.

> **Status:** Version 1 complete (all 6 steps). Library, Practice page with score and streak,
> Calculator, and Slovenian/English interface.

## Languages

Switch with the **SL | EN** buttons in the header. The first visit follows the browser's
language (Slovenian browsers get Slovenian, everything else English); after that your
choice is remembered (localStorage key `subnetlab.language`).

All texts live in [`src/i18n/en.ts`](src/i18n/en.ts) and [`src/i18n/sl.ts`](src/i18n/sl.ts).
TypeScript refuses to build if `sl.ts` is missing a key. Templates support:

| Syntax                                              | Result                                      |
| --------------------------------------------------- | ------------------------------------------- |
| `{name}`                                            | the value; numbers formatted per language   |
| `{n\|one:# bit\|two:# bita\|few:# biti\|other:# bitov}` | the plural form that fits `n` (`#` = the number) |

Slovenian has four plural forms (1 bit, 2 bita, 3 biti, 5 bitov), chosen by the
browser's built-in `Intl.PluralRules`. Numbers follow each language's rules:
`4,094` / `65,536` in English, `4094` / `65.536` in Slovenian.

## Score and streak

- Correct answers earn **1 point (Easy), 2 (Medium) or 3 (Hard)**.
- The **streak** counts correct answers in a row; a wrong answer resets it. Your best streak is kept.
- **Accuracy** is correct answers ÷ checked answers, also per level.
- Unreadable answers (typos) and skipped tasks don't count.
- Everything is saved in your browser's localStorage (key `subnetlab.progress.v1`),
  so it survives closing the tab. "Reset progress" clears it.

## Calculator

Type an address with a prefix and every result appears while you type:
`192.168.10.77/26`, `192.168.10.77/255.255.255.192`, `10.0.0.1 255.255.0.0` (Cisco style) or `2001:db8::1/64`.

- **IPv4:** mask, wildcard, network, broadcast, host range and counts, the AND/OR calculation
  in binary, and a tool to split the network into equal subnets or with VLSM (`Sales=50, IT=20`).
- **IPv6:** compressed and expanded form, network, first/last address, address count,
  each 16-bit group in binary with the prefix bits highlighted, and the first /64 subnets.

## Practice levels

| Level  | Prefixes        | Questions                                                              |
| ------ | --------------- | ---------------------------------------------------------------------- |
| Easy   | /8, /16, /24    | network, broadcast, first host, last host                              |
| Medium | /12 to /30      | the above, plus usable hosts, subnet mask, wildcard mask               |
| Hard   | various         | equal split (subnet #n), VLSM, IPv6 network, IPv6 compress and expand  |

A wrong answer shows the worked solution with the binary calculation.
An answer that can't be read (e.g. `192.168.1`) doesn't count; you can try again.

## Running it

You need [Node.js](https://nodejs.org) (LTS). Then, in this folder:

| Command              | What it does                                                    |
| -------------------- | --------------------------------------------------------------- |
| `npm install`        | Downloads the libraries listed in `package.json` (once)         |
| `npm run dev`        | Starts the app at http://localhost:5173 and reloads on save     |
| `npm test`           | Runs all unit tests once                                        |
| `npm run test:watch` | Re-runs tests every time you save a file                        |
| `npm run build`      | Type-checks everything and builds the production site in `dist/` |
| `npm run lint`       | Looks for common mistakes in the code (oxlint)                  |

## Tech stack

- **React + TypeScript**: UI components, with types that catch mistakes before running
- **Vite**: development server and bundler
- **Tailwind CSS**: styling with utility classes directly in the JSX
- **Vitest + Testing Library**: unit tests and component tests
- **localStorage**: saves your progress in the browser (no backend)

## Folder layout

```
src/
  lib/          Pure TypeScript subnetting logic, no React. Easiest to test.   (Step 2)
  practice/     Task generator, answer checker, explanation builder           (Step 3)
  calculator/   Reads the Calculator input, builds the binary breakdowns       (Step 4)
  progress/     Score and streak, saved to localStorage                       (Step 5)
  i18n/         Texts (en.ts, sl.ts), translate(), language context           (Steps 3, 6)
  components/   Reusable UI pieces (binary view, explanations, ...)
  pages/        Practice and Calculator pages                                  (Steps 3-4)
  test/         Test setup
  App.tsx       Header, navigation, and which page is shown for each URL
  main.tsx      Entry point: mounts <App /> into index.html
```

The key idea: **all the networking math lives in `src/lib` as plain functions**
(input → output, no UI). The React pages only call those functions and display
the result. This keeps the math easy to test and the UI easy to change.

## Subnetting cheat sheet

**IPv4** addresses are 32 bits, written as four 8-bit numbers (octets): `192.168.10.77`.
A **prefix** like `/26` means the first 26 bits are the network part and the remaining 6 are the host part.

| Term              | How to get it                     | Example for 192.168.10.77/26 |
| ----------------- | --------------------------------- | ---------------------------- |
| Subnet mask       | `/26` → 26 ones, then zeros       | 255.255.255.192              |
| Wildcard mask     | invert the mask (NOT)             | 0.0.0.63                     |
| Network address   | IP **AND** mask                   | 192.168.10.64                |
| Broadcast address | network **OR** wildcard           | 192.168.10.127               |
| First host        | network + 1                       | 192.168.10.65                |
| Last host         | broadcast − 1                     | 192.168.10.126               |
| Usable hosts      | 2^(host bits) − 2                 | 2^6 − 2 = 62                 |

Special cases: a **/31** has 2 usable addresses (point-to-point links, RFC 3021) and a **/32** is a single host.

**Splitting into N subnets:** borrow `b` host bits where 2^b ≥ N. A /24 split into 4 gives /26 networks.

**VLSM** (Variable Length Subnet Masking): sort the requirements from largest to smallest,
and give each one the smallest block that fits (hosts + 2 ≤ block size).

**IPv6** addresses are 128 bits, written as eight 16-bit hex groups.
Compressing: drop leading zeros in each group, and replace the *longest* run of
all-zero groups with `::` (only once). `2001:0db8:0000:0000:0000:0000:0000:0001` → `2001:db8::1`.
LANs normally use **/64**: the first 64 bits are the network, the last 64 the interface ID.
