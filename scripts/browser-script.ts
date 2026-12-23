// A script for the browser that goes into a page as it is: the file next to this one, without its
// types. It has no imports, so it needs no bundler.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

export const browserScript = (name: string) => stripTypeScriptTypes(readFileSync(new URL(name, import.meta.url), 'utf8'))
