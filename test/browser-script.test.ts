import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { browserScript } from '../scripts/browser-script.ts'

const SCRIPTS = ['hero.ts', 'race.ts', 'pay.ts', 'menu-button.ts', 'glossary-card.ts']

for (const name of SCRIPTS) {
  test(`${name} goes into a page as plain JavaScript that needs no bundler`, () => {
    const js = browserScript(name)
    assert.ok(js.trim().length > 0)
    assert.doesNotMatch(js, /^\s*(import|export)\s/m, 'a browser script has no imports or exports')
    // Parses as a classic script, so a type annotation left behind would throw here.
    assert.doesNotThrow(() => new Script(js, { filename: name }))
  })
}

test('browserScript fails on a script that does not exist', () => {
  assert.throws(() => browserScript('no-such-script.ts'), /ENOENT/)
})
