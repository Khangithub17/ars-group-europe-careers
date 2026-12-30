/** Password rotation for the single configured administrator. No raw passwords are persisted. */
export const credentialKey = '__private_admin_credential_v1';
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const unhex = (value: string) => Uint8Array.from(value.match(/../g) || [], b => parseInt(b, 16));
function equal(a: string, b: string) {
 if (a.length !== b.length) return false;
 let difference = 0;
 for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
 return difference === 0;
}
export type CredentialStore = {
 read(): Promise<string | null>;
 compareAndSet(previous: string | null, next: string): Promise<boolean>;
};
export type AdminSecrets = {username: string; initialPassword: string; secret: string};
export function adminAuth(secrets: AdminSecrets, store: CredentialStore) {
 const configured = () => !!(secrets.username && secrets.initialPassword && secrets.secret);
 async function mac(value: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secrets.secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))));
 }
 // A purpose-separated secret pepper protects against database-only compromise.
 // PBKDF2 adds work within the Workers Free CPU budget; online attempts are also limited.
 async function digest(password: string, salt: string) {
  const peppered = await mac('admin-password-pepper-v1:' + password);
  const key = await crypto.subtle.importKey('raw', unhex(peppered), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations:10000}, key, 256)));
 }
 async function matches(password: string, record: string | null) {
  if (!configured() || password.length > 256) return false;
  if (record === null) return equal(await mac('bootstrap-check:' + password), await mac('bootstrap-check:' + secrets.initialPassword));
  const parts = record.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1' || !/^[a-f0-9]{32}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) throw Error('Invalid stored administrator credential');
  return equal(await digest(password, parts[1]), parts[2]);
 }
 async function tokenSignature(value: string, record: string | null) {
  const version = record === null ? await mac('bootstrap-version:' + secrets.initialPassword) : record;
  return mac('admin-session-v2:' + secrets.username + ':' + value + ':' + version);
 }
 async function validToken(token: string | undefined, record: string | null) {
  if (!configured() || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || !/^\d{13}$/.test(parts[0]) || !(Number(parts[0]) > Date.now()) || !/^[a-f0-9-]{36}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) return false;
  return equal(parts[2], await tokenSignature(parts.slice(0,2).join('.'), record));
 }
 return {
  async login(username: string, password: string): Promise<string | null> {
   if (!configured()) throw Error('Admin login is not configured');
   if (username.length > 256 || !equal(await mac('admin-user:' + username), await mac('admin-user:' + secrets.username))) return null;
   const record = await store.read();
   if (!await matches(password, record)) return null;
   const value = String(Date.now() + 8*3600000) + '.' + crypto.randomUUID();
   return value + '.' + await tokenSignature(value, record);
  },
  async isAdmin(token: string | undefined) {
   if (!configured() || !token) return false;
   return validToken(token, await store.read());
  },
  async rotate(token: string | undefined, current: string, next: string, confirmation: string) {
   const record = await store.read();
   if (!await validToken(token, record)) return {status:401,error:'Please sign in again.'};
   if (next.length < 12 || next.length > 128 || !next.trim()) return {status:400,error:'Choose a new password of 12–128 characters.'};
   if (next !== confirmation) return {status:400,error:'New passwords do not match.'};
   if (current === next) return {status:400,error:'Choose a different password.'};
   if (!await matches(current, record)) return {status:403,error:'Current password is incorrect.'};
   const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
   const newRecord = 'v1:' + salt + ':' + await digest(next, salt);
   if (!await store.compareAndSet(record, newRecord)) return {status:409,error:'The password was changed elsewhere. Please sign in again.'};
   return {status:200};
  },
 };
}
