# Learning notes

What each step of SubnetLab taught, with links to the code where you can see it.
Read a section, then open the files it mentions and find the idea in real code.

- [Version 1 (Steps 1–6)](#version-1-steps-16)
- [Version 2](#version-2)

---

## Version 1 (Steps 1–6)

### Step 1: Project setup

**Tools and what each one does**

| Tool | Job |
| --- | --- |
| Node.js + npm | Runs JavaScript outside the browser; npm downloads libraries into `node_modules/` |
| Vite | Development server (`npm run dev`) and bundler (`npm run build`) |
| TypeScript | JavaScript with types, so many mistakes are errors *before* the code runs |
| React | Builds the UI from components: functions that return what should be on screen |
| Tailwind CSS | Styling with small classes (`px-4`, `font-bold`) written directly in the JSX |
| Vitest | Runs the tests |
| git | Saves snapshots (commits) of the project, so you can see and undo every change |

**Lessons**

- `package.json` lists the libraries and the `scripts` (`npm test`, `npm run dev`...).
  `package-lock.json` pins the exact versions, so everyone installs the same thing.
- `node_modules/` and `dist/` are never committed: they can be recreated with
  `npm install` and `npm run build`.
- `.gitattributes` with `eol=lf` keeps line endings the same on Windows, Mac and Linux.

### Step 2: The subnetting library (`src/lib`)

**Pure functions.** Every function only takes input and returns output: no screen,
no saving, no randomness. `networkAddress(ip, prefix)` always gives the same answer
for the same input. That makes them easy to test and easy to reuse (the Practice page,
the Calculator and soon the lessons all use the same functions).

**Addresses as numbers.** An IPv4 address is stored as one 32-bit number, so the
networking operations become one line each:

```ts
network   = ip & mask          // AND keeps the network bits
broadcast = network | wildcard // OR sets every host bit to 1
```

JavaScript's bit operators work on *signed* 32-bit numbers, so `>>> 0` turns the
result back into a positive number (see [`ipv4.ts`](src/lib/ipv4.ts)).
IPv6 addresses have 128 bits, too many for a normal number, so they use `BigInt`
(`123n`) in [`ipv6.ts`](src/lib/ipv6.ts).

**Errors as a type.** Bad input throws a `SubnetError` with a `code`
([`errors.ts`](src/lib/errors.ts)) instead of an English sentence. The UI turns
the code into text in the right language later.

**Unit tests.** Each `*.test.ts` file next to the code checks the functions with
known answers, including the edge cases (/0, /31, /32, `::`, invalid input).
If you change the code and a test fails, you broke something.

### Step 3: Practice page

- **Injecting randomness.** The task generator takes an `rng` parameter instead of
  calling `Math.random()` directly. Tests pass a *seeded* generator
  ([`random.ts`](src/practice/random.ts)) that always produces the same numbers,
  so a "random" task can be tested.
- **Explanations are data.** `explain.ts` returns a list of `Step` objects
  (`{ key, params, lines }`), not text. One component draws them, in any language.
- **React state.** `useState` holds what changes (current task, typed answer,
  result). Everything else is *derived*: computed from state on every render
  instead of stored twice.
- **Refs and effects.** After answering, the "Next task" button gets the focus
  through `useRef` + `useEffect`. (A bug we found: `autoFocus` didn't work because
  React reused the same `<button>` element. Testing in a real browser caught it.)

### Step 4: Calculator page

- **Results while you type.** No "Calculate" button: the results are derived from
  the input text on every render.
- **Errors as values.** `attempt()` in [`calculate.ts`](src/calculator/calculate.ts)
  turns "throws an error" into "returns `{ error }`" (or `{ value }` when it worked), so the page can show
  the error without a `try/catch` in the JSX.
- **Small components.** `Card`, `ResultList`, `Ipv4Details`... each does one thing,
  so each file stays short.

### Step 5: Score and streak

- **Immutable updates.** `recordAnswer(progress, level, correct)` returns a *new*
  object and never changes the old one. React notices the change because the object
  is different.
- **localStorage.** The browser's small key-value store. It only holds strings,
  so the progress is saved as JSON. The key has a version (`subnetlab.progress.v1`),
  so a future format can live next to the old one.
- **Never trust saved data.** `loadProgress` checks every value before using it:
  the user (or an old version of the app) may have stored something broken.
- **Custom hooks.** `useProgress()` packs "state + load + save" into one function
  that any page can use.

### Step 6: Two languages

- **One file per language** ([`en.ts`](src/i18n/en.ts), [`sl.ts`](src/i18n/sl.ts)).
  `sl.ts` is typed as `Record<MessageKey, string>`, so TypeScript refuses to build
  if a Slovenian text is missing.
- **Templates.** `{name}` inserts a value; `{n|one:...|two:...|few:...|other:...}`
  picks the plural form with `Intl.PluralRules`. Slovenian has four forms
  (1 bit, 2 bita, 3 biti, 5 bitov). Numbers are formatted per language
  (English `4,094`, Slovenian `4094` and `65.536`).
- **React Context.** The current language is put in a context by `I18nProvider`;
  any component reads it with `useI18n()`, without passing it through every level.
- **`<html lang>`** is updated, so screen readers pronounce the text correctly.

---

## Version 2

The plan: Phase A (design, lessons, practice upgrades, visualizer, quality) runs
fully in the browser. Phase B (accounts, teacher mode, payments) and Phase C
(launch) come after, and each starts with a question to you.

### A0: This file

A project's documentation is part of the project: it goes into git with the code
and changes in the same commit as the code it describes.

### A1: Pages with their own addresses (React Router)

**Before:** one piece of state (`page = 'practice' | 'calculator'`) chose the page.
It worked, but the URL never changed, so you couldn't bookmark the Calculator,
share a link to it, or use the browser's Back button.

**Now:** each page has a URL (`/practice`, `/calculator`), handled by
[React Router](https://reactrouter.com) in [`App.tsx`](src/App.tsx).

- **Client-side routing.** Clicking a `<Link>` does *not* ask the server for a new
  page. The router changes the address bar with the browser's History API and React
  re-renders. That's why switching pages is instant.
- **`<Routes>` and `<Route>`** map URLs to components; the first matching route wins.
  `path="*"` matches everything else, which gives the "Page not found" page.
- **`<NavLink>`** knows whether it points at the current page and then sets
  `aria-current="page"`, so screen readers say "current page". The same flag picks the style.
- **`<Navigate replace>`** redirects. `replace` overwrites the history entry instead
  of adding one, otherwise Back would land on `/` and redirect forward again.
- **Router outside, app inside.** `main.tsx` wraps the app in `<BrowserRouter>`
  (the real address bar). Tests wrap it in `<MemoryRouter initialEntries={['/calculator']}>`
  instead, so each test can start at any URL without touching a real browser history.
  Passing a dependency in from outside is the same trick as the seeded `rng` in Step 3.
- **The server needs a fallback rule.** If you reload `/calculator`, the browser asks
  the *server* for `/calculator`, but there is no such file, only `index.html`.
  [`public/_redirects`](public/_redirects) tells Netlify: "for any path, send
  `index.html`" (status 200, so it isn't a real redirect). Then React Router reads
  the URL and shows the right page. The Vite dev server does this automatically.
- **Page titles.** The tab title follows the page (`Calculator · SubnetLab`),
  which helps you find tabs and is announced by screen readers.

**Kept on purpose:** Practice and Calculator stay mounted and are only hidden, so an
unanswered task survives a quick look at the Calculator. A normal route would unmount
the page and lose its state.
