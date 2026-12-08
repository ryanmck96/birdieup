import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountErrors, memberPrefix, parseIndex, parsePhone } from './signup.ts'

test('handicap index: plus handicaps are negative, commas work, limits hold', () => {
  assert.equal(parseIndex('18.4'), 18.4)
  assert.equal(parseIndex('18,4'), 18.4)
  assert.equal(parseIndex('+2.1'), -2.1)
  assert.equal(parseIndex('0'), 0)
  assert.equal(parseIndex('18.'), 18) // half typed
  assert.equal(parseIndex('54'), 54)
  for (const bad of ['', '54.1', '+10.1', '-3', '12.34', 'abc']) assert.equal(parseIndex(bad), null, bad)
})

test('phone needs a country code', () => {
  assert.equal(parsePhone('+353 85 123 4567'), '+353851234567')
  assert.equal(parsePhone('00971 50-123-4567'), '+971501234567')
  assert.equal(parsePhone('085 123 4567'), null)
})

test('account fields: phone is optional, the rest are checked', () => {
  assert.deepEqual(accountErrors({ name: 'Sam', email: 'sam@example.com', phone: '', password: '12345678' }), {})
  assert.deepEqual(Object.keys(accountErrors({ name: ' ', email: 'sam@', phone: '085', password: 'short' })), ['name', 'email', 'phone', 'password'])
})

test('membership number label follows the golf union', () => {
  assert.equal(memberPrefix('ireland'), 'Golf Ireland')
  assert.equal(memberPrefix('egf'), 'EGF')
  assert.equal(memberPrefix(), 'Membership')
})
