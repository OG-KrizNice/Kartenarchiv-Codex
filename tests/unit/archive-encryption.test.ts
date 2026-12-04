import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decryptArchive, encryptArchive, isEncrypted } from '../../src/modules/backup/encryption.ts'

test('verschlüsselt den vollständigen Inhalt und lehnt falsche Passwörter sowie Manipulation ab', async () => {
  const zip = new TextEncoder().encode('vertraulicher Projektname')
  const password = 'ein-sicheres-Testpasswort'
  const first = await encryptArchive(zip, password)
  const second = await encryptArchive(zip, password)
  assert.ok(isEncrypted(first))
  assert.ok(!isEncrypted(zip))
  assert.notDeepEqual(first, second)
  assert.ok(!new TextDecoder().decode(first).includes('vertraulicher Projektname'))
  assert.deepEqual(await decryptArchive(first, password), zip)
  await assert.rejects(decryptArchive(first, 'falsches-passwort'), /Passwort falsch/)
  const damaged = first.slice()
  damaged[damaged.length - 1] ^= 1
  await assert.rejects(decryptArchive(damaged, password), /beschädigt/)
})
