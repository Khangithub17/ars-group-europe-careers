import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {adminAuth,credentialKey} from '../lib/admin-auth.ts';

const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE site_content (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
db.prepare('INSERT INTO site_content VALUES (?,?)').run('settings','{"custom":"unchanged"}');
const store={
 async read(){return db.prepare('SELECT value FROM site_content WHERE key=?').get(credentialKey)?.value??null},
 async compareAndSet(previous,next){return (previous===null
 ?db.prepare('INSERT INTO site_content VALUES (?,?) ON CONFLICT(key) DO NOTHING').run(credentialKey,next)
 :db.prepare('UPDATE site_content SET value=? WHERE key=? AND value=?').run(next,credentialKey,previous)).changes===1}
};
const settings={username:'isolated-admin',initialPassword:'bootstrap-test-only',secret:'isolated-test-key-with-high-entropy-32bytes'};
let auth=adminAuth(settings,store);
const old=await auth.login(settings.username,settings.initialPassword);
assert(old);assert(await auth.isAdmin(old));assert.equal(await auth.login('wrong',settings.initialPassword),null);
assert.equal((await auth.rotate(undefined,settings.initialPassword,'new-strong-password','new-strong-password')).status,401);
assert.equal((await auth.rotate(old,'wrong','new-strong-password','new-strong-password')).status,403);
assert.equal((await auth.rotate(old,settings.initialPassword,'short','short')).status,400);
assert.equal((await auth.rotate(old,settings.initialPassword,'new-strong-password','unmatched-password')).status,400);
assert.equal((await auth.rotate(old,settings.initialPassword,settings.initialPassword,settings.initialPassword)).status,400);
assert.equal((await auth.rotate(old,settings.initialPassword,'new-strong-password','new-strong-password')).status,200);
assert.match(await store.read(),/^v1:[a-f0-9]{32}:[a-f0-9]{64}$/);
assert(!JSON.stringify(await store.read()).includes('new-strong-password'));
assert.equal(db.prepare("SELECT value FROM site_content WHERE key='settings'").get().value,'{"custom":"unchanged"}');
auth=adminAuth(settings,store); // simulate a restart or separate Worker instance
assert.equal(await auth.isAdmin(old),false);
assert.equal(await auth.login(settings.username,settings.initialPassword),null);
const newSession=await auth.login(settings.username,'new-strong-password');
assert(newSession);assert(await auth.isAdmin(newSession));
const concurrent=await Promise.all([
 auth.rotate(newSession,'new-strong-password','rotated-password-one','rotated-password-one'),
 auth.rotate(newSession,'new-strong-password','rotated-password-two','rotated-password-two'),
]);
assert.deepEqual(concurrent.map(x=>x.status).sort(),[200,409]);
assert.equal(await auth.isAdmin(newSession),false);
const one=await auth.login(settings.username,'rotated-password-one');
const two=await auth.login(settings.username,'rotated-password-two');
assert.equal(Boolean(one)+Boolean(two),1);
assert.equal(await auth.login(settings.username,'new-strong-password'),null);
console.log('PASS: password change, confirmation, authorization, persistence, old sessions/password rejected, concurrent changes atomic and website settings preserved.');
