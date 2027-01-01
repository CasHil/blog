import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fingerprint, readError } from '../scripts/fresh-read.ts'

const post = { title: 'Tea', summary: 'A shop', body: 'Press Pay.' }
const figure = (label: string, colour = 'red') => `<template><p>${label}</p></template>\n<style>p { color: ${colour}; }</style>`
const moves = (colour: string) => `<script setup>go('.dot', '${colour}')</script>`

test('new words in the post or a figure need a new read, a new colour does not', () => {
  const read = fingerprint(post, [figure('Pay')])
  assert.match(read, /^[0-9a-f]{10}$/)
  assert.equal(fingerprint(post, [figure('Pay', 'blue')]), read)
  assert.equal(fingerprint(post, [moves('#F2B705')]), fingerprint(post, [moves('#a9d8f5')]))
  assert.notEqual(fingerprint(post, [figure('Buy')]), read)
  for (const key of ['title', 'summary', 'body']) assert.notEqual(fingerprint({ ...post, [key]: 'other' }, [figure('Pay')]), read)
})

test('a post fails without a fresh read, or when its words changed after it', () => {
  assert.deepEqual(readError('tea', 'abc', 'abc'), [])
  assert.match(readError('tea', null, 'abc')[0], /^posts\/tea\/post\.md: nobody has read this post with fresh eyes\. .*node lint\/fresh-read\.ts --done tea$/)
  assert.match(readError('tea', 'old', 'abc')[0], /the words changed after the last fresh read/)
})
