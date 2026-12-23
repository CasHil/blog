/** Pull requests I made up for the reader to review, and small real versions of the checks. */
export interface Line { code: string, old?: boolean, wrong?: string, hint?: string }
export interface File { name: string, lines: Line[] }
export interface Pull { title: string, files: File[] }

const LIBRARY = 'Why moment again? We’re moving to date-fns.'
const EMPTY = 'Remove this comment, it doesn’t do anything.'
const TEST = 'Do we really need this test? It passes on almost any answer.'

const pull = (title: string, file: string, [old, comment, code, test]: [string, string, string, string]): Pull => ({
  title,
  files: [
    { name: `${file}.ts`, lines: [
      { code: old, old: true, hint: 'That’s the new library, so this file has moved already.' },
      { code: "import moment from 'moment'", wrong: LIBRARY },
      { code: comment, wrong: EMPTY },
      { code, hint: 'You’re close: this line only uses what’s wrong.' },
    ] },
    { name: `${file}.test.ts`, lines: [{ code: test, wrong: TEST }] },
  ],
})

export const pulls = [
  pull('Remind people about their basket', 'reminder', ["import { addDays } from 'date-fns'", '// get the date', 'const day = moment().add(3, \'days\')', 'expect(remind(basket)).toBeDefined()']),
  pull('Show when an order arrives', 'arrival', ["import { format } from 'date-fns'", '// format the date', "const day = moment(eta).format('D MMM')", 'expect(arrival(order)).toBeDefined()']),
  pull('Let people pick a delivery day', 'delivery', ["import { isBefore } from 'date-fns'", '// check if it is late', 'const late = moment().isAfter(day)', 'expect(pick(day)).toBeDefined()']),
]

export const paused: Pull = {
  title: 'Pause a subscription in December',
  files: [
    { name: 'pause.ts', lines: [{ code: "import { addMonths } from 'date-fns'", old: true }, { code: 'return isoDate(addMonths(day, 1))' }] },
    { name: 'pause.test.ts', lines: [{ code: "const until = pause('2026-12-15')" }, { code: "expect(until).toBe('2027-01-15')" }] },
  ],
}

// Answers a broken version could give. A test that passes on all of them catches nothing.
const WRONG_ANSWERS = [null, '', 'Thursday 1 January 1970']
const passes = (test: string, answer: unknown) => test.includes('.toBeDefined()') && answer !== undefined

const checks = [
  (code: string) => code.startsWith('//'),
  (code: string) => /^import .* from 'moment'$/.test(code),
  (code: string) => code.startsWith('expect(') && WRONG_ANSWERS.every((answer) => passes(code, answer)),
]

/** Runs the checks on the lines a pull request adds. */
export function runChecks({ files }: Pull) {
  const added = files.flatMap((file) => file.lines).filter((line) => !line.old)
  const start = performance.now()
  const found = added.filter((line) => checks.some((check) => check(line.code))).length
  return { found, ms: performance.now() - start }
}
