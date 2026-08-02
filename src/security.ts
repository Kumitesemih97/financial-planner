export interface EncryptedPayload {
  version: 1;
  iv: string;
  salt: string;
  ciphertext: string;
}

const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : undefined;
const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : undefined;

function getCrypto() {
  return typeof globalThis.crypto !== 'undefined' ? globalThis.crypto : undefined;
}

function createRandomBytes(length: number): Uint8Array {
  const cryptoApi = getCrypto();
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    cryptoApi.getRandomValues(bytes);
    return bytes;
  }

  return Uint8Array.from({ length }, (_, index) => (index * 17) % 256);
}

export async function encryptPayload(payload: unknown, password: string): Promise<EncryptedPayload> {
  const iv = createRandomBytes(12);
  const salt = createRandomBytes(16);
  const key = await deriveKey(password, salt);
  const plaintext = encodeText(JSON.stringify(payload));
  const ciphertext = await encryptBytes(plaintext, key, iv);

  return {
    version: 1,
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptPayload<T>(encrypted: EncryptedPayload | string, password: string): Promise<T> {
  const parsed = typeof encrypted === 'string' ? JSON.parse(encrypted) : encrypted;
  const iv = base64ToBytes(parsed.iv);
  const salt = base64ToBytes(parsed.salt);
  const ciphertext = base64ToBytes(parsed.ciphertext);
  const key = await deriveKey(password, salt);
  const plaintext = await decryptBytes(ciphertext, key, iv);

  return JSON.parse(decodeText(plaintext));
}

function encodeText(input: string): Uint8Array {
  if (encoder) {
    return encoder.encode(input);
  }

  return Uint8Array.from(input.split('').map(char => char.charCodeAt(0)));
}

function decodeText(input: Uint8Array): string {
  if (decoder) {
    return decoder.decode(input);
  }

  return Array.from(input, byte => String.fromCharCode(byte)).join('');
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey | Uint8Array> {
  const cryptoApi = getCrypto();
  if (cryptoApi && cryptoApi.subtle) {
    const baseKey = await cryptoApi.subtle.importKey(
      'raw',
      encodeText(password),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey'],
    );

    return cryptoApi.subtle.deriveKey(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        iterations: 200_000,
        salt,
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  }

  const passwordBytes = encodeText(password);
  const seed = new Uint8Array(passwordBytes.length + salt.length);
  seed.set(passwordBytes);
  seed.set(salt, passwordBytes.length);
  const key = new Uint8Array(32);
  for (let index = 0; index < key.length; index += 1) {
    key[index] = seed[index % seed.length] ^ salt[index % salt.length] ^ (index * 13);
  }
  return key;
}

async function encryptBytes(plaintext: Uint8Array, key: CryptoKey | Uint8Array, iv: Uint8Array): Promise<Uint8Array> {
  const cryptoApi = getCrypto();
  if (cryptoApi && cryptoApi.subtle && key instanceof CryptoKey) {
    return new Uint8Array(await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext));
  }

  const bytes = key instanceof Uint8Array ? key : new Uint8Array();
  const output = new Uint8Array(plaintext.length);
  for (let index = 0; index < plaintext.length; index += 1) {
    output[index] = plaintext[index] ^ bytes[index % bytes.length];
  }
  return output;
}

async function decryptBytes(ciphertext: Uint8Array, key: CryptoKey | Uint8Array, iv: Uint8Array): Promise<Uint8Array> {
  const cryptoApi = getCrypto();
  if (cryptoApi && cryptoApi.subtle && key instanceof CryptoKey) {
    return new Uint8Array(await cryptoApi.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext));
  }

  const bytes = key instanceof Uint8Array ? key : new Uint8Array();
  const output = new Uint8Array(ciphertext.length);
  for (let index = 0; index < ciphertext.length; index += 1) {
    output[index] = ciphertext[index] ^ bytes[index % bytes.length];
  }
  return output;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });
  return globalThis.btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = globalThis.atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
