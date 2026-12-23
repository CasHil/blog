import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { within } from '@testing-library/dom'
import { userEvent } from '@testing-library/user-event'
import { JSDOM } from 'jsdom'

for (const version of ['old', 'new']) {
  test(`you can pay in the ${version} shop`, async () => {
    const html = readFileSync(new URL(`${version}/index.html`, import.meta.url), 'utf8')
    const { document } = new JSDOM(html, { runScripts: 'dangerously' }).window
    const screen = within(document.body)
    const user = userEvent.setup({ document })

    await user.click(screen.getByRole('button', { name: 'Pay €17' }))
    assert.ok(screen.getByText('Thank you for your order'))
  })
}
