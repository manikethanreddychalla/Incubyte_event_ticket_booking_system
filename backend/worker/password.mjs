// Workers Web Crypto caps PBKDF2 at 100,000 iterations.
export async function hashPassword(password, salt = crypto.randomUUID()) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 100000, salt: bytes.encode(salt) },
    key,
    256,
  );
  return salt + ':' + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
