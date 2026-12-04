const magic = new TextEncoder().encode('MKAENC01')
const saltLength = 16
const ivLength = 12
const headerLength = magic.length + saltLength + ivLength
const tagLength = 16

export function isEncrypted(bytes: Uint8Array) {
  return magic.every((byte, index) => bytes[index] === byte)
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  )
}

export async function encryptArchive(zip: Uint8Array, password: string) {
  if (password.length < 12 || password.length > 256) throw new Error('Das Passwort muss 12 bis 256 Zeichen lang sein.')
  const salt = crypto.getRandomValues(new Uint8Array(saltLength))
  const iv = crypto.getRandomValues(new Uint8Array(ivLength))
  const header = new Uint8Array(headerLength)
  header.set(magic)
  header.set(salt, magic.length)
  header.set(iv, magic.length + saltLength)
  const key = await derive(password, salt)
  const encrypted = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: header, tagLength: 128 }, key, new Uint8Array(zip),
  ))
  const bytes = new Uint8Array(headerLength + encrypted.length)
  bytes.set(header)
  bytes.set(encrypted, headerLength)
  return bytes
}

export async function decryptArchive(input: Uint8Array<ArrayBuffer>, password?: string) {
  if (!isEncrypted(input) || input.length < headerLength + tagLength) {
    throw new Error('Ungültiges verschlüsseltes Archiv.')
  }
  if (!password || password.length > 256) throw new Error('Dieses Archiv benötigt ein gültiges Passwort.')
  const salt = input.slice(magic.length, magic.length + saltLength)
  const iv = input.slice(magic.length + saltLength, headerLength)
  const key = await derive(password, salt)
  try {
    return new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: input.subarray(0, headerLength), tagLength: 128 },
      key, input.subarray(headerLength),
    ))
  } catch {
    throw new Error('Passwort falsch oder verschlüsseltes Archiv beschädigt.')
  }
}
