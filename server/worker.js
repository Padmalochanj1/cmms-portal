// Version 5.5, 22.12.2026
// Materials module for the Electrical sections (unit flag mat): materials.json (catalogue, a SAP code is added once), stock.json (current quantities, changed atomically), stock-log/YYYY-MM.json (history).
// Actions mat_load, mat_log, mat_issue (admin, user), mat_add, mat_import, mat_update, mat_stockin (admin, management), mat_adjust (admin). notif_add can carry materials consumed: the stock is checked and deducted first, and put back if the notification cannot be saved.
// Version 5.4, 19.12.2026
// Limits are visible only to the administrator and to management (view only). Other users never receive them: load sends no limits and blanks the acceptance criteria of reading items; order_detail removes the limits (and Watch flag) from saved readings; the new action limit_check tells the checklist only which items have no limit (missing) or are decided by hand (manual).
// Limits for measuring items, equipment wise (limits.json in each section folder): a reading is mandatory and numeric, and OK / NOT OK is decided by the Worker from the reading and the limit of that equipment (equipment limit, else the type default).
// With requireLimits true a checklist cannot be saved while an item has no limit. A reading inside the limit but beyond a Watch value stays OK and is flagged Watch. Outside the limit it is NOT OK and needs a note (more than 20 characters), which gives ATTENTION as before.
// New actions limits_get and limits_save (administrator); load returns the limits; every saved item keeps the limit it was judged against.
// Version 5.3, 17.12.2026
// Stay signed in in the installed app (PWA): sign-in with remember:true gives a 30-day session (6 hours otherwise); super admin always 6 hours. A password reset or removal still ends it.
// Version 5.2, 10.12.2026
// Faster sign-in: user and profile files are cached for 20 seconds, lookups run in parallel, the login log no longer holds up the reply
// Version 5.1, 10.12.2026
// Sign-in without choosing plant and section; new usernames are unique across all plants
// Version 5.0, 10.12.2026
// Central user list (central-users.json), super admin, HOD and Division Head sign-in, one USERS variable
// Version 4.11, 10.12.2026
// admin_add_user: the administrator adds users of the own section; they are stored (password hashed) in the section's users.json
// Version 4.10, 10.12.2026
// Files above 1 MB are read in full (git blobs API), so a save can no longer replace a large file with only the new entry
// Sample passwords are refused at sign-in and as a new password
// Sign-in limit per user and per network address; unknown users and blocked attempts are no longer written to the data repo
// Version 4.9, 28.11.2026
// Operation dashboard, view only, for every Electrical and Mechanical user of a plant that has an Operation section (dpr_load with sec ops)
// Version 4.8, 27.11.2026
// E&I renamed to Electrical (display names only; section id ei, folders and secrets unchanged)
// Version 4.7, 27.11.2026
// Coal Washery Operation (DPR): unit coal-washery:ops now has the roles admin, entry, mgmt and hod; data folder coal-washery-ops/ (settings.json, data/YYYY-MM.json); same actions as Coke Oven (dpr_load, dpr_save, dpr_delete, dpr_settings_save)
// Version 4.6, 27.11.2026
// HOD is now a user type of the Operation section (role hod in USERS_COKE_OVEN_OPS and USERS_COAL_WASHERY_OPS). The separate HOD section and the units coal-washery:hod / coke-oven:hod are removed.
// Version 4.2, 26.11.2026
// HOD sign-in for each plant (units coal-washery:hod and coke-oven:hod, secrets USERS_COAL_WASHERY_HOD and USERS_COKE_OVEN_HOD): read-only (management) access to every section of the plant
// Version 4.1, 24.11.2026
// New section Mechanical for Coal Washery and Coke Oven: units coal-washery:mech and coke-oven:mech, own users, own data folders, same pages and logic as Electrical.
// A Mechanical section without master.json starts with an empty master, so people can sign in before the equipment data is uploaded.
// Version 4.0.1, 24.11.2026
// Fix: the shared clean() helper was removed with the old Operation code; saving a checklist failed with 'clean is not defined'
// Version 4.0, 22.11.2026
// Coke Oven Operation rebuilt as the Daily Production Report (DPR) from the Excel sheet: folder coke-oven-dpr/, actions dpr_load, dpr_save, dpr_delete, dpr_settings_save
// Version 3.5, 21.11.2026
// Login log for the whole website: one file per day in the data repo, logs/login-YYYY-MM-DD.json (no screen in the website)
// Version 3.4, 20.11.2026
// order_detail: closure, saved checklist and extra-order record of one order (all roles), for the order details popup
// Version 3.3, 20.11.2026
// Order type IO (Improvement Order) added to Create order
// Version 3.2, 19.11.2026
// New plant RMHS, section Electrical (folder rmhs-ei/, users secret USERS_RMHS_EI)
// Version 3.1, 19.11.2026
// Notification type Interruption; additional orders carry a type (PM, CM, IM, OM) that is also the start of the order number
// MTTR / MTBF: reliability_range returns Breakdown notifications and corrective orders (Attention actions, Additional orders) with their repair times
// Electrical user profiles (name, employee code, department, function) in profiles.json, edited by the administrator
// Deferred orders are rescheduled to a new date; additional orders; Attention creates a corrective order (all stored in extras/YYYY-MM.json)
// Management users can read the Admin history; new Compliance range action (admin and management)
// Start and End time given in order closing
// Variables (Worker > Settings > Variables and Secrets): GH_TOKEN (secret), GH_REPO, SECRET (secret, long random text),
// USERS (secret, JSON like {"admin":["<your-password>","admin"],"user01":["<your-password>","user"]}), ALLOWED_ORIGIN (optional, e.g. https://yourname.github.io)
const enc = new TextEncoder(), dec = new TextDecoder();
const bin = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return s; };
const b64u = u8 => btoa(bin(u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function sign(env, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data))));
}
async function who(env, t) {
  const [p, s] = String(t || '').split('.');
  if (!p || !s || s !== await sign(env, p)) throw new Error('Session expired. Please sign in again.');
  const o = JSON.parse(dec.decode(unb64(p.replace(/-/g, '+').replace(/_/g, '/'))));
  if (o.exp < Date.now()) throw new Error('Session expired. Please sign in again.');
  const key = o.k || 'coal-washery:ei';
  return { user: o.u, role: o.r, key, mc: !!o.mc, v: o.v || '', m: !!o.m, l: !!o.l, unit: o.m ? { type: 'ops', hodSections: ['ei', 'mech', 'ops'] } : UNITS[key] };
}
async function issue(env, u, role, key, mc, v, m, long) {
  const payload = b64u(enc.encode(JSON.stringify({ u, r: role, k: key, mc: mc ? 1 : 0, v: v || '', m: m ? 1 : 0, l: long ? 1 : 0, exp: Date.now() + (long ? 30 * 864e5 : 216e5) })));   // session lasts 6 hours; 30 days when the user signed in from the installed app (PWA)
  return payload + '.' + await sign(env, payload);
}
// ---------- Passwords: the Cloudflare secret holds the first password; a changed or reset password is stored hashed in users.json
const PBKDF2_ITER = 10000;
const unb64u = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
async function hashPw(pw, salt, iter) { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256)); }
async function makeEntry(pw, extra, iter = PBKDF2_ITER) { const salt = crypto.getRandomValues(new Uint8Array(16)); return { s: b64u(salt), h: b64u(await hashPw(pw, salt, iter)), i: iter, ...extra }; }
const verifyPw = async (pw, e) => b64u(await hashPw(pw, unb64u(e.s), e.i)) === e.h;
const isSample = s => /change[-_ ]?me/i.test(String(s));   // example passwords are public, so they are never accepted
const pwOk = s => typeof s === 'string' && s.length >= 8 && s.length <= 64 && /[A-Za-z]/.test(s) && /\d/.test(s);
function tempPw() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; let p; do { p = Array.from(crypto.getRandomValues(new Uint8Array(10)), x => A[x % A.length]).join(''); } while (!pwOk(p)); return p; }
// ---------- Users. USERS variable: {"super":{name:[password,"superadmin"]}, plant:{section:{name:[password,role]}}}. Everyone else: central-users.json
const json = (env, v) => { try { return JSON.parse(env[v] || '{}'); } catch (_) { throw new Error('Check the ' + v + ' setting in Cloudflare.'); } };
const isNew = U => Object.keys(U).length > 0 && Object.values(U).every(v => !Array.isArray(v));
const keyOf = unit => Object.keys(UNITS).find(k => UNITS[k] === unit);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const superList = env => ({ ...(isNew(json(env, 'USERS')) ? json(env, 'USERS').super : {}), ...json(env, 'SUPERADMIN') });
function secretUsers(env, key, imported) {
  const U = json(env, 'USERS'), [p, s] = key.split(':'), v = UNITS[key].users, fresh = isNew(U);
  const old = imported ? {} : v === 'USERS' ? (fresh ? {} : U) : json(env, v);
  return { ...old, ...((fresh && U[p] && U[p][s]) || {}) };
}
const getStore = async env => (await readCached({ ...env, F: '' }, 'central-users.json')).data || { imported: false, users: {} };
async function saveStore(env, change, msg) {
  const E = { ...env, F: '' };
  for (let i = 0; i < 4; i++) {
    const f = await read(E, 'central-users.json'), d = f.data || { imported: false, users: {} };
    await change(d);
    const r = await write(E, 'central-users.json', d, f.sha, msg); if (r.ok) return;
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function accounts(env, store, key) {
  const out = Object.create(null);
  if (key === 'super') { for (const [n, v] of Object.entries(superList(env))) out[n] = { pw: v[0], role: 'superadmin' }; return out; }
  if (key !== 'mgmt') {
    for (const [n, v] of Object.entries(secretUsers(env, key, store.imported))) out[n] = { pw: v[0], role: v[1] };
    if (!store.imported) for (const [n, e] of Object.entries(((await readCached({ ...env, F: folderOf(env, UNITS[key]) }, 'users.json')).data || {}).users || {})) {
      if (!out[n] && e.role) out[n] = { role: e.role };
      if (out[n]) out[n].rec = e;
    }
  }
  for (const [id, e] of Object.entries(store.users)) if (id.startsWith(key + '/')) {
    const n = id.slice(key.length + 1); out[n] = { ...out[n], role: e.role, plants: e.plants, rec: e };
  }
  return out;
}
const allUsers = async (env, unit) => Object.fromEntries(Object.entries(await accounts(env, await getStore(env), keyOf(unit))).map(([n, a]) => [n, [null, a.role]]));
async function setPassword(env, key, name, extra, pw) {
  const a = (await accounts(env, await getStore(env), key))[name]; if (!a) throw new Error('Unknown user.');
  const entry = await makeEntry(pw, extra);
  await saveStore(env, d => { d.users[key + '/' + name] = { ...d.users[key + '/' + name], ...entry, role: a.role, ...(a.plants ? { plants: a.plants } : {}) }; }, 'password ' + name);
  return entry;
}
const checkPw = (a, p) => a.rec ? verifyPw(String(p), a.rec) : a.pw === p;
async function changePassword(env, b, me) {
  if (!pwOk(b.newPassword)) throw new Error('The new password must be 8 to 64 characters and contain a letter and a number.');
  if (isSample(b.newPassword)) throw new Error('This is a sample password. Choose a different one.');
  if (b.newPassword === b.oldPassword) throw new Error('Choose a password different from the current one.');
  const key = me.m ? 'mgmt' : me.key, a = (await accounts(env, await getStore(env), key))[me.user];
  if (!a || !(await checkPw(a, String(b.oldPassword || '')))) throw new Error('The current password is wrong.');
  const e = await setPassword(env, key, me.user, { mc: 0, at: new Date().toISOString(), by: me.user }, b.newPassword);
  return { ok: true, token: await issue(env, me.user, me.role, me.key, false, e.at, me.m, me.l) };
}
const PLANTS = ['coal-washery', 'coke-oven', 'rmhs'];
async function mgmtSession(env, name, a, plant, mc, long) {
  const plants = a.plants || [], p = plants.includes(plant) ? plant : plants[0];
  if (!p) throw new Error('No plant is assigned to this user.');
  return { token: await issue(env, name, 'hod', p + ':ops', mc, a.rec && a.rec.at, 1, long), user: name, role: 'hod', plant: p, plants, unit: p, name: '', mustChange: !!mc };
}
async function superHandle(env, b, me) {
  const store = await getStore(env), at = new Date().toISOString();
  if (b.action === 'su_list') {
    const users = [];
    for (const key of [...Object.keys(UNITS), 'mgmt']) for (const [n, a] of Object.entries(await accounts(env, store, key)))
      users.push({ scope: key, username: n, role: a.role, plants: a.plants || [], profile: (a.rec && a.rec.profile) || {}, fixed: !store.users[key + '/' + n] });
    return { users, imported: store.imported, scopes: [...Object.entries(UNITS).map(([k, u]) => ({ id: k, name: u.name, roles: u.roles.filter(r => r !== 'hod') })), { id: 'mgmt', name: 'Management', roles: ['hod', 'divhead'] }], plants: PLANTS };
  }
  if (b.action === 'su_import') {
    if (store.imported) throw new Error('Users are already imported.');
    const add = {}, skipped = [], merged = [];
    for (const key of Object.keys(UNITS)) for (const [n, a] of Object.entries(await accounts(env, store, key))) {
      if (!a.rec && isSample(a.pw)) { skipped.push(key + '/' + n); continue; }
      const rec = a.rec || await makeEntry(String(a.pw), { mc: 1, at }, 1000);      // low count keeps the import within the CPU limit; changed at first sign-in
      if (a.role === 'hod') {
        const id = 'mgmt/' + n, p = key.split(':')[0];
        if (add[id]) { add[id].plants.push(p); merged.push(n); } else add[id] = { ...rec, role: 'hod', plants: [p] };
      } else add[key + '/' + n] = { ...rec, role: a.role };
    }
    await saveStore(env, d => { d.users = { ...add, ...d.users }; d.imported = true; }, 'import users');
    return { count: Object.keys(add).length, skipped, merged };
  }
  const scope = String(b.scope), name = String(b.username || '').trim(), id = scope + '/' + name;
  if (scope !== 'mgmt' && !own(UNITS, scope)) throw new Error('Choose a section.');
  const a = (await accounts(env, store, scope))[name];
  if (b.action === 'su_save') {
    const roles = scope === 'mgmt' ? ['hod', 'divhead'] : UNITS[scope].roles.filter(r => r !== 'hod'), plants = PLANTS.filter(p => (b.plants || []).includes(p));
    if (!roles.includes(b.role)) throw new Error('Select the user type.');
    if (scope === 'mgmt' && (!plants.length || (b.role === 'hod' && plants.length !== 1))) throw new Error('Tick one plant for an HOD, or one or more for a Division Head.');
    const profile = Object.fromEntries(['name', 'empCode', 'department', 'function'].map(k => [k, String((b.profile || {})[k] || '').trim().slice(0, 60)]));
    const extra = { role: b.role, ...(scope === 'mgmt' ? { plants, ...(Object.values(profile).some(Boolean) ? { profile } : {}) } : {}) };
    if (b.isNew) {
      if (!/^[A-Za-z][A-Za-z0-9_.-]{2,29}$/.test(name) || name in {}) throw new Error('Username: 3 to 30 letters, numbers, dot, dash or underscore, starting with a letter.');
      for (const k of [...Object.keys(UNITS), 'mgmt', 'super']) if (Object.keys(await accounts(env, store, k)).some(x => x.toLowerCase() === name.toLowerCase())) throw new Error('This username already exists.');
      const temp = tempPw(), entry = await makeEntry(temp, { mc: 1, at, by: me.user });
      await saveStore(env, d => { if (d.users[id]) throw new Error('This username already exists.'); d.users[id] = { ...entry, ...extra }; }, 'add ' + id);
      return { temp };
    }
    if (!a || !store.users[id]) throw new Error('This account comes from Cloudflare. Import users first, or edit it there.');
    await saveStore(env, d => { d.users[id] = { ...d.users[id], ...extra, at }; }, 'edit ' + id);
    return { ok: true };
  }
  if (!a) throw new Error('Unknown user.');
  if (b.action === 'su_reset') { const temp = tempPw(); await setPassword(env, scope, name, { mc: 1, at, by: me.user }, temp); return { temp }; }
  if (b.action === 'su_remove') {
    if (!store.imported || a.pw !== undefined) throw new Error('This account is also in a Cloudflare variable. Import users and remove it there first.');
    await saveStore(env, d => { delete d.users[id]; }, 'remove ' + id);
    return { ok: true };
  }
  throw new Error('Unknown action');
}
// ---------- User profiles (Electrical sections only): profiles.json = { profiles: { username: { name, empCode, department, function } } } ----------
const PROFILE_FIELDS = { name: 60, empCode: 20, department: 60, function: 60 };
const profilesOf = async env => ((await readCached(env, 'profiles.json')).data || {}).profiles || {};
async function profileGet(env, me) {
  const P = await profilesOf(env), out = { user: me.user, role: me.role, profile: P[me.user] || {} };
  if (me.role === 'admin') { const users = await allUsers(env, me.unit); out.users = Object.keys(users).map(u => ({ username: u, role: users[u][1], profile: P[u] || {} })); }
  return out;
}
async function profileSave(env, b, me) {
  if (me.role !== 'admin') throw new Error('Admin access only.');
  if (!Object.prototype.hasOwnProperty.call(await allUsers(env, me.unit), b.username)) throw new Error('Unknown user.');
  const src = b.profile || {}, prof = {}; for (const k of Object.keys(PROFILE_FIELDS)) prof[k] = String(src[k] == null ? '' : src[k]).trim().slice(0, PROFILE_FIELDS[k]);
  for (let i = 0; i < 4; i++) {
    const f = await read(env, 'profiles.json'), d = f.data || { profiles: {} }; d.profiles = d.profiles || {};
    d.profiles[b.username] = prof;
    const r = await write(env, 'profiles.json', d, f.sha, 'profile ' + b.username + ' by ' + me.user);
    if (r.ok) return { ok: true, profile: prof };
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function adminUsers(env, me) {
  if (me.role !== 'admin') throw new Error('Admin access only.');
  const all = await accounts(env, await getStore(env), me.key);
  return { users: Object.entries(all).filter(([, a]) => a.role !== 'admin').map(([n, a]) => ({ username: n, role: a.role, custom: !!a.rec, mustChange: !!(a.rec && a.rec.mc) })) };
}
async function adminReset(env, b, me) {
  if (me.role !== 'admin') throw new Error('Admin access only.');
  const a = (await accounts(env, await getStore(env), me.key))[b.username];
  if (!a || a.role === 'admin') throw new Error('Only the super admin can reset this user.');
  const temp = tempPw();
  await setPassword(env, me.key, b.username, { mc: 1, at: new Date().toISOString(), by: me.user }, temp);
  return { ok: true, username: b.username, temp };
}
// Plant + section units. Add a line here (and a USERS secret) to open a new section, e.g. Operation.
const UNITS = {
  'coal-washery:ei': { name: 'Coal Washery Electrical', mat: true, folder: 'coal-washery-ei/', folderVar: 'CW_FOLDER', users: 'USERS', roles: ['admin', 'user', 'mgmt'] },   // CW_FOLDER = root keeps the data at the repo top level
  'coke-oven:ei': { name: 'Coke Oven Electrical', mat: true, folder: 'coke-oven-ei/', users: 'USERS_COKE_OVEN_EI', roles: ['admin', 'user', 'mgmt'] },
  'rmhs:ei': { name: 'RMHS Electrical', mat: true, folder: 'rmhs-ei/', users: 'USERS_RMHS_EI', roles: ['admin', 'user', 'mgmt'] },
  'coal-washery:mech': { name: 'Coal Washery Mechanical', folder: 'coal-washery-mech/', users: 'USERS_COAL_WASHERY_MECH', blank: true, roles: ['admin', 'user', 'mgmt'] },
  'coke-oven:mech': { name: 'Coke Oven Mechanical', folder: 'coke-oven-mech/', users: 'USERS_COKE_OVEN_MECH', blank: true, roles: ['admin', 'user', 'mgmt'] },
  'coke-oven:ops': { name: 'Coke Oven Operation', folder: 'coke-oven-dpr/', users: 'USERS_COKE_OVEN_OPS', type: 'ops', roles: ['admin', 'entry', 'mgmt', 'hod'], hodSections: ['ei', 'mech', 'ops'] },   // roles: admin = Administrator, entry = Data Entry, mgmt = Management, hod = HOD (view only, every section of the plant)
  'coal-washery:ops': { name: 'Coal Washery Operation', folder: 'coal-washery-ops/', users: 'USERS_COAL_WASHERY_OPS', type: 'ops', cw: true, roles: ['admin', 'entry', 'mgmt', 'hod'], hodSections: ['ei', 'mech', 'ops'] }
};
const folderOf = (env, unit) => { const v = unit.folderVar && env[unit.folderVar]; return v ? (v === 'root' ? '' : String(v).replace(/\/*$/, '/')) : unit.folder; };
const MEM = new Map(), WINDOW = 600;   // fallback counter if KV is missing or unavailable (kept only while this Worker instance runs)
async function failCount(env, k) {
  const m = MEM.get(k), local = m && m.until > Date.now() ? m.n : 0;
  try { return Math.max(local, env.KV ? +(await env.KV.get(k) || 0) : 0); } catch (_) { return local; }
}
async function failAdd(env, k, n) {
  if (MEM.size > 5000) MEM.clear();
  MEM.set(k, { n, until: Date.now() + WINDOW * 1000 });
  try { if (env.KV) await env.KV.put(k, String(n), { expirationTtl: WINDOW }); } catch (_) {}
}
// Sign-in by username and password only. If both match more than one section, the website asks which one.
async function login(env, plant, section, u, p, ip, remember) {
  u = String(u || ''); p = String(p || '');
  const fk = 'fail:' + u.toLowerCase().slice(0, 40), ik = 'failip:' + (ip || 'unknown');
  const [fails, ipFails] = await Promise.all([failCount(env, fk), failCount(env, ik)]);
  if (fails >= 5 || ipFails >= 30) throw new Error('Too many wrong attempts. Try again in 10 minutes.');
  const bad = async why => { await failAdd(env, fk, fails + 1); await failAdd(env, ik, ipFails + 1); throw Object.assign(new Error('Wrong username or password'), { why }); };
  const store = await getStore(env), found = [], ok = [], keys = [...Object.keys(UNITS), 'mgmt', 'super'];
  const lists = await Promise.all(keys.map(k => accounts(env, store, k)));
  for (let i = 0; i < keys.length; i++) {
    const a = lists[i][u]; if (!a) continue;
    found.push(keys[i]); if (await checkPw(a, p)) ok.push([keys[i], a]);
  }
  if (!found.length) return bad('unknown user');
  if (!ok.length) return bad('wrong password');
  if (isSample(p)) throw Object.assign(new Error('This sample password is blocked. Ask the administrator to set a new password.'), { why: 'sample password' });
  const asked = plant === 'mgmt' || plant === 'super' ? plant : plant + ':' + section;
  const hit = plant ? ok.find(x => x[0] === asked) : ok.length === 1 ? ok[0] : null;
  if (!hit) return { choices: ok.map(([k]) => ({ plant: k.split(':')[0], section: k.split(':')[1] || 'all', name: k === 'mgmt' ? 'Management' : k === 'super' ? 'Super Admin' : UNITS[k].name })) };
  const [key, a] = hit, mc = !!(a.rec && a.rec.mc);
  if (key === 'mgmt') return mgmtSession(env, u, a, '', mc, remember);
  if (key === 'super') return { token: await issue(env, u, 'superadmin', 'super'), user: u, role: 'superadmin', unit: 'Super Admin', name: '' };
  const unit = UNITS[key], [pl, sec] = key.split(':');
  if (!unit.roles.includes(a.role)) throw Object.assign(new Error('This user has no valid role.'), { why: 'no valid role' });
  const name = ((await profilesOf({ ...env, F: folderOf(env, unit) }))[u] || {}).name || '';
  return { token: await issue(env, u, a.role, key, mc, a.rec && a.rec.at, 0, remember), user: u, role: a.role, unit: unit.name, name, mustChange: mc, plant: pl, section: sec };
}
const gh = (env, method, path, body) => fetch('https://api.github.com/repos/' + env.GH_REPO + '/contents/' + path, { method, body: body && JSON.stringify(body),
  headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'cmms-worker', 'X-GitHub-Api-Version': '2022-11-28' } });
async function read(env, path) {
  const r = await gh(env, 'GET', (env.F || '') + path); if (r.status === 404) return { data: null };
  if (!r.ok) throw new Error('GitHub read failed: ' + r.status);
  const j = await r.json(); let c = j.content;
  if (!c && j.size > 0) {          // above 1 MB the contents API sends no content: fetch the same version as a blob (up to 100 MB)
    const br = await fetch('https://api.github.com/repos/' + env.GH_REPO + '/git/blobs/' + j.sha, { headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'cmms-worker', 'X-GitHub-Api-Version': '2022-11-28' } });
    if (!br.ok) throw new Error('GitHub read failed: ' + br.status);
    c = (await br.json()).content;
    if (!c) throw new Error('GitHub read failed: no content for ' + path + '. Nothing was saved.');
  }
  return { data: c ? JSON.parse(dec.decode(unb64(c.replace(/\n/g, '')))) : null, sha: j.sha };
}
const RC = new Map();            // short cache for files that are read on every request (kept per Worker instance, so a change shows everywhere within 20 seconds)
async function readCached(env, path) {
  const k = (env.F || '') + path, c = RC.get(k);
  if (c && c.until > Date.now()) return c.v;
  const v = await read(env, path);
  if (RC.size > 200) RC.clear();
  RC.set(k, { v, until: Date.now() + 20000 });
  return v;
}
const write = async (env, path, obj, sha, msg) => {
  const r = await gh(env, 'PUT', (env.F || '') + path, { message: msg, sha, content: btoa(bin(enc.encode(JSON.stringify(obj)))) });
  if (r.ok) RC.delete((env.F || '') + path);
  return r;
};
// ---------- Extra orders: rescheduled (deferred), additional, and corrective (from Attention). Stored per month in extras/YYYY-MM.json ----------
const monthsBetween = (a, b) => { const out = [], end = b.slice(0, 7), d = new Date(a.slice(0, 7) + '-01T00:00:00Z'); for (;;) { const m = d.toISOString().slice(0, 7); out.push(m); if (m >= end) break; d.setUTCMonth(d.getUTCMonth() + 1); } return out; };
const isoDay = t => new Date(t).toISOString().slice(0, 10);
async function readExtras(env, months) { const out = []; await Promise.all(months.map(async m => { out.push(...(((await read(env, 'extras/' + m + '.json')).data) || [])); })); return out; }
async function addExtra(env, rec) {            // idempotent: an order number is stored once
  const path = 'extras/' + rec.due.slice(0, 7) + '.json';
  for (let i = 0; i < 4; i++) {
    const f = await read(env, path), list = f.data || [];
    if (list.some(x => x.no === rec.no)) return { duplicate: true };
    list.push(rec);
    const r = await write(env, path, list, f.sha, 'extra order ' + rec.no);
    if (r.ok) return { ok: true };
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function ensureResched(env, rec, me) {   // rec = the Deferred closure record (has newDate)
  const master = (await read(env, 'master.json')).data || {}, e = (master.equipment || []).find(x => x.id === rec.eq) || {};
  const src = (await readExtras(env, [rec.due.slice(0, 7)])).find(x => x.no === rec.no);
  const m = /-R(\d+)$/.exec(rec.no), root = rec.no.replace(/-R\d+$/, ''), no = root + '-R' + (m ? +m[1] + 1 : 1);
  return addExtra(env, { no, due: rec.newDate, eq: rec.eq, name: e.name || rec.name, loc: e.loc || '', crit: e.crit || '', type: e.type || '', freq: rec.freq, kind: 'resched', otype: src ? src.otype || '' : '',
    chk: src ? src.chk !== false : true, title: src ? src.title || '' : '', desc: src ? src.desc || '' : '', src: rec.no, by: me.user, at: new Date().toISOString() });
}
async function addAdditional(env, r, me) {
  const s = (x, n) => String(x == null ? '' : x).trim().slice(0, n);
  if (!DATE_RE.test(String(r.due))) throw new Error('Select the due date.');
  if (r.due < isoDay(Date.now() - 864e5)) throw new Error('The due date cannot be in the past.');
  if (!['PM', 'CM', 'IM', 'OM', 'IO'].includes(r.otype)) throw new Error('Select the type of order.');
  const title = s(r.title, 120); if (!title) throw new Error('Enter a job title.');
  const master = (await read(env, 'master.json')).data || {}, e = (master.equipment || []).find(x => x.id === r.eq);
  if (!e) throw new Error('Select the equipment.'); if (e.status === 'Inactive') throw new Error('This equipment is inactive.');
  const path = 'extras/' + r.due.slice(0, 7) + '.json';
  for (let i = 0; i < 4; i++) {
    const f = await read(env, path), list = f.data || [];
    const pre = r.otype + '-' + String(e.id).slice(-4) + '-' + r.due.slice(2).replace(/-/g, '') + '-';
    const seq = list.filter(x => String(x.no).startsWith(pre)).length + 1;
    const rec = { no: pre + String(seq).padStart(2, '0'), otype: r.otype, due: r.due, eq: e.id, name: e.name || '', loc: e.loc || '', crit: e.crit || '', type: e.type || '',
      freq: 'Additional', kind: 'additional', chk: false, title, desc: s(r.desc, 2000), by: me.user, at: new Date().toISOString() };
    list.push(rec);
    const res = await write(env, path, list, f.sha, 'additional order ' + rec.no);
    if (res.ok) return { ok: true, no: rec.no };
    if (res.status !== 409 && res.status !== 422) throw new Error('GitHub write failed: ' + res.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function ensureAttentionNotification(env, closure, measurement) {
  const attentionItems = (measurement.items || []).filter(x => String(x.result || '').toUpperCase() === 'ATTENTION');
  if (!attentionItems.length) return false;

  const date = String(closure.on || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid closure date for Attention notification.');
  await addExtra(env, { no: 'ACT-' + String(closure.no).slice(0, 52), due: date, eq: String(closure.eq || measurement.eq || ''), name: String(closure.name || measurement.name || ''), loc: String(measurement.loc || ''), crit: String(measurement.crit || ''), type: String(measurement.type || ''),
    freq: 'Corrective', kind: 'attention', otype: 'CM', chk: false, title: 'Attention items from ' + closure.no, desc: attentionItems.map(x => String(x.item || '').trim()).filter(Boolean).join('; ').slice(0, 1500), src: String(closure.no), by: 'System', at: new Date().toISOString() });
  const path = 'notifications/' + date.slice(0, 7) + '.json';
  const names = attentionItems.map(x => String(x.item || '').trim()).filter(Boolean);
  const description = 'Maintenance order ' + closure.no + ' for ' + closure.name +
    ' was closed with ' + attentionItems.length + ' Attention item(s).' +
    (names.length ? ' Items: ' + names.join('; ') : '');

  for (let i = 0; i < 4; i++) {
    const f = await read(env, path), list = f.data || [];
    if (list.some(x => x.autoSource === 'closure-attention' && x.orderNo === closure.no)) return true;

    const rec = {
      id: crypto.randomUUID(),
      no: 'ATT-' + String(closure.no).replace(/[^A-Za-z0-9-]/g, '').slice(-40),
      date,
      area: String(measurement.loc || ''),
      eq: String(closure.eq || measurement.eq || ''),
      eqName: String(closure.name || measurement.name || ''),
      type: 'Attention',
      title: String(closure.no) + ' closed with Attention',
      desc: description,
      team: '',
      by: 'System',
      at: new Date().toISOString(),
      orderNo: String(closure.no),
      autoSource: 'closure-attention'
    };
    list.push(rec);
    const result = await write(env, path, list, f.sha, 'automatic Attention notification for ' + closure.no);
    if (result.ok) return true;
    if (result.status !== 409 && result.status !== 422) throw new Error('Could not save automatic Attention notification: ' + result.status);
  }
  throw new Error('The server is busy. Please try again.');
}

// ---------- Limits for measuring items (limits.json in the section folder) ----------
// { rev, requireLimits, defaults: { itemId: { min, max, wmin, wmax } }, equipment: { eqId: { itemId: { min, max, wmin, wmax } } }, by, at }
// min / max = the limit (a reading outside it is NOT OK); wmin / wmax = Watch values inside the limit (a reading beyond them is OK but flagged Watch).
// An equipment limit replaces the type default of the same item as a whole; no entry means the default is used.
const LIM_KEYS = ['min', 'max', 'wmin', 'wmax'];
const numOrNull = v => (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) ? null : Number(v);
function limitFor(lm, eq, id) {
  if (!lm) return null;
  const e = lm.equipment && own(lm.equipment, eq) && lm.equipment[eq] && own(lm.equipment[eq], id) ? lm.equipment[eq][id] : null;
  const o = e || (lm.defaults && own(lm.defaults, id) ? lm.defaults[id] : null);
  if (!o || typeof o !== 'object') return null;
  const r = {}; let any = false;
  for (const k of LIM_KEYS) { const v = numOrNull(o[k]); if (v !== null && Number.isFinite(v)) { r[k] = v; if (k === 'min' || k === 'max') any = true; } }
  return any ? r : null;
}
function judge(l, v) {
  if ((l.min !== undefined && v < l.min) || (l.max !== undefined && v > l.max)) return { ok: 'NOT OK', watch: false };
  return { ok: 'OK', watch: (l.wmin !== undefined && v < l.wmin) || (l.wmax !== undefined && v > l.wmax) };
}
// Called when a checklist is saved: reading items need a number; the result of an item with a limit is decided here, whatever the browser sent.
async function applyLimits(env, rec) {
  if (!Array.isArray(rec.items) || !rec.items.length) throw new Error('Invalid checklist.');
  const lib = {};
  for (const r of ((((await readCached(env, 'master.json')).data) || {}).library || [])) lib[r.id] = r;
  if (!rec.items.some(it => it && lib[it.id] && lib[it.id].readReq === 'Yes')) return rec;
  const lm = (await read(env, 'limits.json')).data, eq = String(rec.eq || '');
  rec.items = rec.items.map(it => {
    const r = it && lib[it.id];
    if (!r || r.readReq !== 'Yes') return it;
    const raw = it.reading, v = typeof raw === 'number' ? raw : (typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN);
    if (!Number.isFinite(v)) throw new Error('Enter a number as the reading for "' + r.item + '".');
    const o = { ...it, reading: v, unit: r.unit || it.unit || '', criteria: r.criteria || '' };
    const l = limitFor(lm, eq, r.id);
    if (!l) {
      if (lm && lm.requireLimits === true) throw new Error('No limit is set for "' + r.item + '" on ' + eq + '. The administrator must set it on the Limits page before this checklist can be saved.');
      return o;                                  // no limit and not required: the person decides OK / NOT OK as before
    }
    const j = judge(l, v), note = String(o.notes || '').trim();
    if (j.ok === 'NOT OK' && note.length <= 20) throw new Error('The reading of "' + r.item + '" is NOT OK. Write a note of more than 20 characters in its Notes box and save again.');
    Object.assign(o, l, { ok: j.ok, result: j.ok === 'OK' ? 'PASS' : 'ATTENTION', auto: true });
    if (j.watch) o.watch = true; else delete o.watch;
    return o;
  });
  return rec;
}
async function saveLimits(env, b, me) {
  const inp = b.limits;
  if (!inp || typeof inp !== 'object') throw new Error('Invalid data');
  const m = (await read(env, 'master.json')).data || {}, items = {};
  for (const r of (m.library || [])) if (r.readReq === 'Yes') items[r.id] = r;
  const eqs = new Set((m.equipment || []).map(e => e.id));
  const one = (o, where) => {
    if (!o || typeof o !== 'object') return null;
    const r = {};
    for (const k of LIM_KEYS) { const v = numOrNull(o[k]); if (v !== null && !Number.isFinite(v)) throw new Error('Limits must be numbers (' + where + ').'); if (v !== null) r[k] = v; }
    if (r.min === undefined && r.max === undefined) { if (Object.keys(r).length) throw new Error('Enter a minimum or a maximum (' + where + ').'); return null; }
    if (r.min !== undefined && r.max !== undefined && r.min > r.max) throw new Error('The minimum is above the maximum (' + where + ').');
    if (r.wmin !== undefined && (r.min === undefined || r.wmin < r.min || (r.max !== undefined && r.wmin > r.max))) throw new Error('"Watch below" needs a minimum and must lie inside the limit (' + where + ').');
    if (r.wmax !== undefined && (r.max === undefined || r.wmax > r.max || (r.min !== undefined && r.wmax < r.min))) throw new Error('"Watch above" needs a maximum and must lie inside the limit (' + where + ').');
    return r;
  };
  const defaults = {}, equipment = {};
  for (const [id, o] of Object.entries(inp.defaults || {})) { if (!items[id]) continue; const c = one(o, id); if (c) defaults[id] = c; }
  for (const [eq, byItem] of Object.entries(inp.equipment || {})) {
    if (!eqs.has(eq) || !byItem || typeof byItem !== 'object') continue;
    for (const [id, o] of Object.entries(byItem)) { if (!items[id]) continue; const c = one(o, eq + ' / ' + id); if (c) (equipment[eq] = equipment[eq] || {})[id] = c; }
  }
  const f = await read(env, 'limits.json'), cur = f.data;
  if (((cur && cur.rev) || 0) !== (Number(inp.rev) || 0)) throw new Error('The limits were changed by someone else. Reload the Limits page and try again.');
  const out = { rev: ((cur && cur.rev) || 0) + 1, requireLimits: inp.requireLimits === true, defaults, equipment, by: me.user, at: new Date().toISOString() };
  const r = await write(env, 'limits.json', out, f.sha, 'limits by ' + me.user);
  if (!r.ok) throw new Error('GitHub write failed: ' + r.status);
  return { ok: true, limits: out };
}
// ---------- Materials (the Electrical sections, unit flag mat) ----------
// materials.json = { items: [{ sap, key, desc, unit, loc, min, make, grp, by, at }] }   the catalogue; a material is added once, only its quantity changes afterwards
// stock.json = { rev, q: { key: quantity }, done: [request ids] }   the current quantities; this small file is checked and changed in one atomic write (sha), so stock can never go below zero
// stock-log/YYYY-MM.json = [{ id, at, date, by, type, sap, desc, unit, qty (signed), bal, eq, eqName, area, ref, note, notif }]   the history; nothing is deleted
const matKey = s => { const t = String(s || '').toUpperCase().replace(/\s+/g, ''); return /^\d+$/.test(t) ? (t.replace(/^0+/, '') || '0') : t; };   // 000012345 and 12345 are the same SAP code
const descKey = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const SAP_RE = /^[A-Z0-9][A-Z0-9._\/-]{0,39}$/, WHOLE = new Set(['nos', 'no', 'pcs', 'pc', 'set', 'sets', 'pair', 'pairs', 'each', 'ea']);
const r3 = x => Math.round(x * 1000) / 1000, txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const opDate = () => new Date(Date.now() + 19800000 - 21600000).toISOString().slice(0, 10);     // operating day: IST, day starts at 06:00
function qtyOf(v, unit, what, zeroOk) {
  const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
  if (!Number.isFinite(n) || n < 0 || (!zeroOk && n === 0)) throw new Error(what + ' must be a number' + (zeroOk ? '.' : ' above zero.'));
  if (n > 1e7) throw new Error(what + ' is too large.');
  if (WHOLE.has(String(unit).toLowerCase()) && !Number.isInteger(n)) throw new Error(what + ' must be a whole number (unit ' + unit + ').');
  return r3(n);
}
const simDesc = (a, b) => { const x = new Set(descKey(a).split(' ')), y = new Set(descKey(b).split(' ')); if (x.size < 2 || y.size < 2) return 0; let i = 0; for (const t of x) if (y.has(t)) i++; return i / (x.size + y.size - i); };
const matCatalogue = async (env, fresh) => { const f = fresh ? await read(env, 'materials.json') : await readCached(env, 'materials.json'); return { items: f.data && Array.isArray(f.data.items) ? f.data.items : [], sha: f.sha }; };
// moves: [{ key, d }] (change) or [{ key, to }] (set to a counted quantity). meta: { reqId, unmark, label, msg }. All or nothing; a request id already done is not repeated.
async function stockMove(env, moves, meta) {
  for (let i = 0; i < 6; i++) {
    const f = await read(env, 'stock.json'), cur = f.data && f.data.q ? f.data : { rev: 0, q: {}, done: [] }, done = Array.isArray(cur.done) ? cur.done : [];
    if (meta.reqId && !meta.unmark && done.includes(meta.reqId)) return { duplicate: true, bal: {}, delta: {} };
    const q = { ...cur.q }, bal = {}, delta = {};
    for (const m of moves) {
      const before = q[m.key] || 0, nv = r3(m.to !== undefined ? m.to : before + m.d);
      if (nv < 0) throw new Error('Not enough stock of ' + ((meta.label && meta.label[m.key]) || m.key) + ' (available ' + before + ').');
      q[m.key] = nv; bal[m.key] = nv; delta[m.key] = r3(nv - before);
    }
    const nd = meta.unmark ? done.filter(x => x !== meta.reqId) : (meta.reqId ? [...done, meta.reqId].slice(-400) : done);
    const res = await write(env, 'stock.json', { rev: (cur.rev || 0) + 1, q, done: nd }, f.sha, meta.msg || 'stock');
    if (res.ok) return { duplicate: false, bal, delta };
    if (res.status !== 409 && res.status !== 422) throw new Error('GitHub write failed: ' + res.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function stockLog(env, entries) {            // the history; the stock file is the truth, so a failure here is not shown to the user
  if (!entries.length) return;
  const path = 'stock-log/' + entries[0].date.slice(0, 7) + '.json';
  for (let i = 0; i < 5; i++) {
    const f = await read(env, path), list = Array.isArray(f.data) ? f.data : [];
    const r = await write(env, path, [...list, ...entries], f.sha, 'stock log');
    if (r.ok || (r.status !== 409 && r.status !== 422)) return;
  }
}
const logEntry = (me, type, it, qty, bal, x) => ({ id: crypto.randomUUID(), at: new Date().toISOString(), date: opDate(), by: me.user, type, sap: it.sap, desc: it.desc, unit: it.unit, qty, bal, eq: x.eq || '', eqName: x.eqName || '', area: x.area || '', ref: x.ref || '', note: x.note || '', notif: x.notif || '' });
// Issue of material (one or more lines). Used by mat_issue and by the notification page.
async function stockOut(env, me, lines, ctx) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 25) throw new Error('Choose 1 to 25 materials.');
  const by = new Map((await matCatalogue(env, true)).items.map(i => [i.key, i])), merged = new Map(), label = {};
  for (const l of lines) {
    const key = matKey(l && l.sap), it = by.get(key);
    if (!it) throw new Error('Material ' + txt(l && l.sap, 40) + ' is not in the stock list.');
    merged.set(key, r3((merged.get(key) || 0) + qtyOf(l.qty, it.unit, 'Quantity of ' + it.sap))); label[key] = it.sap + ' (' + it.desc + ')';
  }
  const moves = [...merged].map(([key, q]) => ({ key, d: -q })), res = await stockMove(env, moves, { reqId: ctx.reqId, label, msg: 'issue by ' + me.user });
  const out = moves.map(m => { const it = by.get(m.key); return { sap: it.sap, desc: it.desc, unit: it.unit, loc: it.loc, qty: -m.d }; });
  if (res.duplicate) return { duplicate: true, lines: out, bal: {} };
  await stockLog(env, moves.map(m => logEntry(me, 'ISSUE', by.get(m.key), m.d, res.bal[m.key], ctx)));
  return { duplicate: false, lines: out, bal: res.bal };
}
async function stockBack(env, me, lines, ctx) {      // puts an issue back (notification could not be saved)
  const by = new Map((await matCatalogue(env, true)).items.map(i => [i.key, i])), moves = lines.map(l => ({ key: matKey(l.sap), d: l.qty }));
  const res = await stockMove(env, moves, { reqId: ctx.reqId, unmark: true, msg: 'issue reversed' });
  await stockLog(env, moves.map(m => logEntry(me, 'REVERSAL', by.get(m.key) || { sap: m.key, desc: '', unit: '' }, m.d, res.bal[m.key], { ...ctx, note: 'Notification could not be saved' })));
}
function newItem(b, me) {
  const sap = txt(b.sap, 40).toUpperCase().replace(/\s+/g, ''), desc = txt(b.desc, 200), unit = txt(b.unit, 12), loc = txt(b.loc, 60);
  if (!SAP_RE.test(sap)) throw new Error('Enter a valid SAP code (letters, digits and . _ / - only).');
  if (desc.length < 3) throw new Error('Enter the material description.');
  if (!unit) throw new Error('Enter the unit (Nos, m, kg, ...).');
  if (!loc) throw new Error('Enter the storage location.');
  const qty = qtyOf(b.qty === '' || b.qty == null ? 0 : b.qty, unit, 'Quantity', true), min = b.min === '' || b.min == null ? null : qtyOf(b.min, unit, 'Minimum stock', true);
  return { qty, item: { sap, key: matKey(sap), desc, unit, loc, min, make: txt(b.make, 100), grp: txt(b.grp, 60), by: me.user, at: new Date().toISOString() } };
}
async function matAdd(env, b, me) {
  const { qty, item } = newItem(b, me);
  for (let i = 0; i < 6; i++) {
    const f = await read(env, 'materials.json'), items = f.data && Array.isArray(f.data.items) ? f.data.items : [];
    const same = items.find(x => x.key === item.key);
    if (same) throw new Error('SAP code ' + same.sap + ' is already in the stock list (' + same.desc + '). A material is added only once. Use Add stock to change its quantity.');
    const dk = descKey(item.desc), dup = items.find(x => descKey(x.desc) === dk);
    if (dup) throw new Error('This description is already used by SAP code ' + dup.sap + '. Use Add stock for that material.');
    if (b.confirmSimilar !== true) { const sim = items.filter(x => simDesc(x.desc, item.desc) >= 0.8).slice(0, 5); if (sim.length) return { needsConfirm: true, similar: sim.map(x => ({ sap: x.sap, desc: x.desc })) }; }
    if (items.length >= 20000) throw new Error('The stock list is full.');
    const r = await write(env, 'materials.json', { items: [...items, item] }, f.sha, 'material ' + item.sap + ' by ' + me.user);
    if (r.ok) {
      if (qty > 0) {
        try { const m = await stockMove(env, [{ key: item.key, d: qty }], { msg: 'opening stock ' + item.sap }); await stockLog(env, [logEntry(me, 'OPENING', item, qty, m.bal[item.key], { note: 'Opening quantity' })]); }
        catch (e) { throw new Error('The material was added, but its quantity could not be saved. Use Add stock to enter it.'); }
      }
      return { ok: true };
    }
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function matImport(env, b, me) {              // rows of a CSV file; every row is checked like Add material, a duplicate is rejected and reported
  const rows = Array.isArray(b.rows) ? b.rows.slice(0, 400) : [];
  if (!rows.length) throw new Error('No rows.');
  for (let i = 0; i < 6; i++) {
    const f = await read(env, 'materials.json'), items = f.data && Array.isArray(f.data.items) ? f.data.items : [], keys = new Set(items.map(x => x.key)), descs = new Set(items.map(x => descKey(x.desc))), added = [], rejected = [];
    rows.forEach((row, n) => {
      try {
        const { qty, item } = newItem(row, me), dk = descKey(item.desc);
        if (keys.has(item.key)) throw new Error('SAP code already in the stock list');
        if (descs.has(dk)) throw new Error('Description already in the stock list');
        if (items.length + added.length >= 20000) throw new Error('The stock list is full');
        keys.add(item.key); descs.add(dk); added.push({ qty, item });
      } catch (e) { rejected.push({ row: (Number(b.start) || 0) + n + 1, sap: txt(row && row.sap, 40), reason: e.message }); }
    });
    if (!added.length) return { added: 0, rejected };
    const r = await write(env, 'materials.json', { items: [...items, ...added.map(a => a.item)] }, f.sha, 'materials import by ' + me.user);
    if (r.ok) {
      const withQty = added.filter(a => a.qty > 0);
      if (withQty.length) {
        try { const m = await stockMove(env, withQty.map(a => ({ key: a.item.key, d: a.qty })), { msg: 'opening stock import' }); await stockLog(env, withQty.map(a => logEntry(me, 'OPENING', a.item, a.qty, m.bal[a.item.key], { note: 'Opening quantity (upload)' }))); }
        catch (e) { throw new Error('The materials were added, but their quantities could not be saved. Use Add stock to enter them.'); }
      }
      return { added: added.length, rejected };
    }
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function matUpdate(env, b, me) {
  const key = matKey(b.sap), isAdmin = me.role === 'admin';
  for (let i = 0; i < 6; i++) {
    const f = await read(env, 'materials.json'), items = f.data && Array.isArray(f.data.items) ? f.data.items : [], k = items.findIndex(x => x.key === key);
    if (k < 0) throw new Error('Material not found.');
    const it = { ...items[k] }, loc = txt(b.loc, 60);
    if (!loc) throw new Error('Enter the storage location.');
    it.loc = loc; it.min = b.min === '' || b.min == null ? null : qtyOf(b.min, it.unit, 'Minimum stock', true); it.make = txt(b.make, 100); it.grp = txt(b.grp, 60);
    if (isAdmin && b.desc !== undefined && txt(b.desc, 200) !== it.desc) {
      const d = txt(b.desc, 200); if (d.length < 3) throw new Error('Enter the material description.');
      if (items.some((x, j) => j !== k && descKey(x.desc) === descKey(d))) throw new Error('This description is already used by another material.');
      it.desc = d;
    }
    items[k] = it;
    const r = await write(env, 'materials.json', { items }, f.sha, 'material ' + it.sap + ' edited by ' + me.user);
    if (r.ok) return { ok: true };
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
async function matHandle(env, b, me) {
  if (!me.unit || me.unit.mat !== true) throw new Error('Materials are not available in this section.');
  const canAdd = me.role === 'admin' || me.role === 'mgmt', isAdmin = me.role === 'admin';
  const need = async (sap) => { const it = (await matCatalogue(env, true)).items.find(x => x.key === matKey(sap)); if (!it) throw new Error('Material not found.'); return it; };
  if (b.action === 'mat_load') {
    const cat = await matCatalogue(env, false), st = (await read(env, 'stock.json')).data;
    return { items: cat.items.map(({ sap, key, desc, unit, loc, min, make, grp }) => ({ sap, key, desc, unit, loc, min, make, grp })), q: (st && st.q) || {} };
  }
  if (b.action === 'mat_log') {
    if (!DATE_RE.test(String(b.from)) || !DATE_RE.test(String(b.to))) throw new Error('Invalid date');
    const nd = Math.round((Date.parse(b.to) - Date.parse(b.from)) / 864e5) + 1;
    if (nd < 1 || nd > 93) throw new Error('Choose a period of 1 to 93 days.');
    const key = b.sap ? matKey(b.sap) : '', list = [];
    for (const m of monthsBetween(b.from, b.to)) for (const x of ((await read(env, 'stock-log/' + m + '.json')).data || [])) if (x.date >= b.from && x.date <= b.to && (!key || matKey(x.sap) === key)) list.push(x);
    list.sort((p, q) => (q.at > p.at ? 1 : -1));
    return { list: list.slice(0, 1500), more: list.length > 1500 };
  }
  if (b.action === 'mat_issue') {
    if (me.role === 'mgmt') throw new Error('Management users have view-only access to issue. Ask a user to issue the material.');
    const mst = (await readCached(env, 'master.json')).data || {}, eq = b.eq ? (mst.equipment || []).find(x => x.id === String(b.eq)) : null, note = txt(b.note, 300);
    if (b.eq && !eq) throw new Error('Choose the equipment from the list.');
    if (!eq && note.length < 5) throw new Error('Choose the equipment, or write the purpose in the remarks.');
    const reqId = /^[A-Za-z0-9-]{8,64}$/.test(String(b.reqId || '')) ? String(b.reqId) : crypto.randomUUID();
    const r = await stockOut(env, me, [{ sap: b.sap, qty: b.qty }], { reqId, eq: eq ? eq.id : '', eqName: eq ? eq.name : '', area: eq ? eq.loc : '', note, ref: txt(b.ref, 40) });
    return { ok: true, duplicate: r.duplicate, bal: r.bal };
  }
  if (!canAdd) throw new Error('Only Administrator and Management can change the stock list.');
  if (b.action === 'mat_add') return matAdd(env, b, me);
  if (b.action === 'mat_import') return matImport(env, b, me);
  if (b.action === 'mat_update') return matUpdate(env, b, me);
  if (b.action === 'mat_stockin') {
    const it = await need(b.sap), qty = qtyOf(b.qty, it.unit, 'Quantity'), reqId = /^[A-Za-z0-9-]{8,64}$/.test(String(b.reqId || '')) ? String(b.reqId) : crypto.randomUUID();
    const m = await stockMove(env, [{ key: it.key, d: qty }], { reqId, msg: 'stock in ' + it.sap + ' by ' + me.user });
    if (!m.duplicate) await stockLog(env, [logEntry(me, 'RECEIPT', it, qty, m.bal[it.key], { ref: txt(b.ref, 40), note: txt(b.note, 300) })]);
    return { ok: true, bal: m.bal };
  }
  if (b.action === 'mat_adjust') {
    if (!isAdmin) throw new Error('Only the Administrator can correct stock.');
    const it = await need(b.sap), to = qtyOf(b.qty, it.unit, 'Counted quantity', true), note = txt(b.note, 300);
    if (note.length < 5) throw new Error('Write the reason for the correction.');
    const m = await stockMove(env, [{ key: it.key, to }], { msg: 'stock corrected ' + it.sap + ' by ' + me.user });
    if (m.delta[it.key] !== 0) await stockLog(env, [logEntry(me, 'ADJUST', it, m.delta[it.key], m.bal[it.key], { note })]);
    return { ok: true, bal: m.bal };
  }
  throw new Error('Unknown action');
}
const seeLimits = me => me.role === 'admin' || me.role === 'mgmt';
const hideCriteria = m => ({ ...m, library: (m.library || []).map(r => r.readReq === 'Yes' ? { ...r, criteria: '' } : r) });
async function addRecord(env, dir, rec, me) {
  let measurementForClosure = null;
  if (dir === 'closures') {                       // keep only known fields; start and end times are required to close an order
    const s = (x, n) => String(x == null ? '' : x).slice(0, n), T = /^([01]\d|2[0-3]):[0-5]\d$/;
    const r2 = { no: s(rec.no, 60), due: rec.due, eq: s(rec.eq, 40), name: s(rec.name, 120), freq: s(rec.freq, 20), action: rec.action, on: s(rec.on, 10), rem: s(rec.rem, 500), start: s(rec.start, 5), end: s(rec.end, 5), newDate: rec.action === 'Deferred' ? s(rec.newDate, 10) : undefined };
    if (!['Closed', 'Deferred'].includes(r2.action)) throw new Error('Invalid action.');
    if (r2.action === 'Deferred' && (!/^\d{4}-\d{2}-\d{2}$/.test(r2.newDate) || r2.newDate <= r2.due || r2.newDate < r2.on)) throw new Error('Select the new date for the deferred order. It must be after the due date and not in the past.');
    if ((r2.start && !T.test(r2.start)) || (r2.end && !T.test(r2.end))) throw new Error('Enter the times as hours and minutes.');
    if (r2.action === 'Closed' && (!r2.start || !r2.end)) throw new Error('Enter the start time and end time before closing the order.');
    rec = r2;
  } else { rec = clean(rec); if (dir === 'measurements') rec = await applyLimits(env, rec); }

  for (let i = 0; i < 4; i++) {
    const path = dir + '/' + rec.due + '.json', f = await read(env, path), list = f.data || [];
    const existing = list.find(x => x.no === rec.no);

    if (existing) {
      if (dir === 'closures' && existing.action === 'Closed') {
        try {
          const m = (await read(env, 'measurements/' + rec.due + '.json')).data || [];
          const measurement = m.find(x => x.no === rec.no);
          if (measurement && (measurement.items || []).some(x => String(x.result || '').toUpperCase() === 'ATTENTION')) {
            await ensureAttentionNotification(env, existing, measurement);
            return { duplicate: true, attentionNotification: true };
          }
        } catch (_) {
          return { duplicate: true, attentionNotificationPending: true };
        }
      }
      return { duplicate: true };
    }

    if (dir === 'closures' && rec.action === 'Closed') {
      const xo = (await readExtras(env, [rec.due.slice(0, 7)])).find(x => x.no === rec.no);   // extra orders without a checklist are closed directly
      if (!(xo && xo.chk === false)) {
        const m = (await read(env, 'measurements/' + rec.due + '.json')).data || [];
        measurementForClosure = m.find(x => x.no === rec.no) || null;
        if (!measurementForClosure) throw new Error('Save the checklist before closing this order.');
      }
    }
    if (dir === 'closures' && rec.action === 'Deferred') await ensureResched(env, rec, me);     // new order on the new date first; safe to repeat

    rec.by = me.user;
    rec.at = new Date().toISOString();
    list.push(rec);
    const r = await write(env, path, list, f.sha, dir + ' ' + rec.no);
    if (r.ok) {
      if (dir === 'closures' && rec.action === 'Closed' && measurementForClosure &&
          (measurementForClosure.items || []).some(x => String(x.result || '').toUpperCase() === 'ATTENTION')) {
        try {
          await ensureAttentionNotification(env, rec, measurementForClosure);
          return { ok: true, attentionNotification: true };
        } catch (_) {
          // The order closure is already saved. Return its success and let a retry complete the alert.
          return { ok: true, attentionNotificationPending: true };
        }
      }
      return { ok: true };
    }
    if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
  }
  throw new Error('The server is busy. Please try again.');
}
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
async function addNotif(env, r, me) {
  const s = (x, n) => String(x || '').trim().slice(0, n);
  if (!DATE_RE.test(String(r.date))) throw new Error('Invalid date');
  const rec = { date: r.date, area: s(r.area, 80), eq: s(r.eq, 40), eqName: s(r.eqName, 120), type: r.type, title: s(r.title, 120), desc: s(r.desc, 2000), team: s(r.team, 300) };
  if (!['Planned', 'Breakdown', 'Improvement', 'Interruption'].includes(rec.type)) throw new Error('Choose a notification type.');
  if (!rec.area || !rec.eq || !rec.title || !rec.desc) throw new Error('Area, equipment, title and description are required.');
  if (rec.type === 'Breakdown') {
    const h = Number(r.delayHours), m = Number(r.delayMinutes);
    if (r.delayHours == null || r.delayMinutes == null || !Number.isInteger(h) || h < 0 || !Number.isInteger(m) || m < 0 || m > 59) throw new Error('Enter valid breakdown hours and minutes (minutes must be 0-59).');
    rec.delayHours = h; rec.delayMinutes = m; rec.delay = h * 60 + m;
  }
  if (rec.type === 'Improvement') { const k = [...new Set((Array.isArray(r.kpis) ? r.kpis : []).filter(x => 'PQCDSM'.includes(x) && x.length === 1))]; if (!k.length) throw new Error('Select at least one KPI.'); rec.kpis = k; }
  const reqId = /^[A-Za-z0-9-]{8,64}$/.test(String(r.reqId || '')) ? String(r.reqId) : crypto.randomUUID();
  rec.id = reqId; rec.by = me.user; rec.at = new Date().toISOString();
  const mats = Array.isArray(r.materials) ? r.materials : [];
  let issued = null;
  if (mats.length) {                                       // materials consumed: the stock is checked and deducted first (all or nothing)
    if (!me.unit || me.unit.mat !== true) throw new Error('Materials are not available in this section.');
    issued = await stockOut(env, me, mats, { reqId, eq: rec.eq, eqName: rec.eqName, area: rec.area, note: 'Notification: ' + rec.title.slice(0, 80), notif: rec.id });
    rec.materials = issued.lines.map(l => ({ sap: l.sap, desc: l.desc, unit: l.unit, loc: l.loc, qty: l.qty }));
  }
  const path = 'notifications/' + rec.date.slice(0, 7) + '.json';
  try {
    for (let i = 0; i < 4; i++) {
      const f = await read(env, path), list = f.data || [], again = list.find(x => x.id === rec.id);
      if (again) return { ok: true, no: again.no };            // the same request sent twice
      const seq = list.filter(x => x.eq === rec.eq && x.date === rec.date).length + 1;   // same equipment and date: 01, 02, ...
      rec.no = 'NTF-' + rec.eq.slice(-4) + '-' + rec.date.slice(2).replace(/-/g, '') + '-' + String(seq).padStart(2, '0'); list.push(rec);
      const res = await write(env, path, list, f.sha, 'notification ' + rec.no);
      if (res.ok) { if (issued && !issued.duplicate) await stockRefNo(env, rec.id, rec.no); return { ok: true, no: rec.no }; }
      if (res.status !== 409 && res.status !== 422) throw new Error('GitHub write failed: ' + res.status);
    }
    throw new Error('The server is busy. Please try again.');
  } catch (e) {
    if (issued && !issued.duplicate) { try { await stockBack(env, me, issued.lines, { reqId, notif: rec.id, eq: rec.eq, eqName: rec.eqName, area: rec.area }); } catch (_) {} }   // the notification was not saved: the stock is put back
    throw e;
  }
}
async function stockRefNo(env, notifId, no) {              // writes the notification number into the stock history lines of this notification
  const path = 'stock-log/' + opDate().slice(0, 7) + '.json';
  try { for (let i = 0; i < 3; i++) { const f = await read(env, path); if (!Array.isArray(f.data)) return; const list = f.data.map(x => x.notif === notifId ? { ...x, ref: no } : x); const r = await write(env, path, list, f.sha, 'stock log ref'); if (r.ok || (r.status !== 409 && r.status !== 422)) return; } } catch (_) {}
}
// Cleans a record before it is saved (used for closures and saved checklists): limits text, depth and size
function clean(v, d = 0) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return v.slice(0, 500);
  if (d > 4) return null;
  if (Array.isArray(v)) return v.slice(0, 100).map(x => clean(x, d + 1));
  if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v).slice(0, 60)) o[String(k).slice(0, 40)] = clean(v[k], d + 1); return o; }
  return null;
}
// ---------- Coke Oven Operation: Daily Production Report (DPR) ----------
// Data folder coke-oven-dpr/ :  settings.json = plant settings,  data/YYYY-MM.json = { days: { 'YYYY-MM-DD': { v: { field: value }, by, at, ed: [ { by, at } ] } } }
// Only the typed values are stored; every calculated value is worked out in the website. Roles: admin = all, entry = enter and correct data, mgmt = view only.
const DPR_TEXT = ['dpR', 'dbR', 'j1r', 'j8r'];
const DPR_DEF = { annualCapacity: 250000, steamCapacity: 82, standardMinutes: 1440, beltResetMonthly: true };
const DPR_TEXT_CW = ['rmk'];   // Coal Washery DPR: remarks
const DPR_DEF_CW = { dailyCapacity: 0, standardMinutes: 1440, processLossPct: 0.5, magnetiteFactor: 1.19 };   // dailyCapacity 0 = not set
const istToday = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const monthsFromTo = (a, b) => { const out = []; let y = +a.slice(0, 4), m = +a.slice(5); const ey = +b.slice(0, 4), em = +b.slice(5); while (y < ey || (y === ey && m <= em)) { out.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } } return out; };
async function dprSettings(env, def) { return { ...(def || DPR_DEF), ...(((await read(env, 'settings.json')).data) || {}) }; }
async function dprHandle(env, b, me) {
  const canWrite = me.role === 'admin' || me.role === 'entry';
  const cw = !!me.unit.cw, TEXT = cw ? DPR_TEXT_CW : DPR_TEXT, DEF = cw ? DPR_DEF_CW : DPR_DEF;
  if (b.action === 'dpr_load') {                // every month from the first month with data up to the month asked; 30 months at most (30 reads, the limit is 50)
    const set = await dprSettings(env, DEF), to = /^\d{4}-\d{2}$/.test(String(b.to)) ? b.to : istToday().slice(0, 7);
    let ms = monthsFromTo(set.firstMonth && set.firstMonth <= to ? set.firstMonth : to, to), truncated = false;
    if (ms.length > 30) { ms = ms.slice(-30); truncated = true; }
    const months = {}; await Promise.all(ms.map(async m => { const d = (await read(env, 'data/' + m + '.json')).data; if (d && d.days) months[m] = d.days; }));
    return { settings: set, months, today: istToday(), role: me.role, truncated };
  }
  if (b.action === 'dpr_save') {
    if (!canWrite) throw new Error('You do not have permission to enter data.');
    const date = String(b.date);
    if (!DATE_RE.test(date)) throw new Error('Choose a valid date.');
    if (date > new Date(Date.parse(istToday()) + 864e5).toISOString().slice(0, 10)) throw new Error('A future date cannot be entered.');
    const v = {}, src = b.v && typeof b.v === 'object' ? b.v : {}; let n = 0;
    for (const k of Object.keys(src)) {
      if (!/^[a-z][a-zA-Z0-9]{1,5}$/.test(k)) continue; if (++n > 260) break;
      const x = src[k];
      if (TEXT.includes(k)) { const t = String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300); if (t) v[k] = t; }
      else if (x !== '' && x != null) { const num = Number(x); if (!Number.isFinite(num) || Math.abs(num) > 1e9) throw new Error('Check the value of ' + k + '.'); v[k] = Math.round(num * 1e6) / 1e6; }
    }
    if (!Object.keys(v).length) throw new Error('Nothing to save for this date.');
    const path = 'data/' + date.slice(0, 7) + '.json';
    for (let i = 0; i < 4; i++) {
      const f = await read(env, path), d = f.data && f.data.days ? f.data : { days: {} }, old = d.days[date], at = new Date().toISOString();
      if (old && b.base && old.at !== b.base && !b.force) throw new Error('This date was saved by ' + old.by + ' at ' + String(old.at).slice(11, 16) + ' UTC after you opened it. Reload the date to see their entry.');
      d.days[date] = { v, by: me.user, at, ed: old ? [...(old.ed || []), { by: old.by, at: old.at }].slice(-20) : [] };
      const r = await write(env, path, d, f.sha, 'DPR ' + date + ' by ' + me.user);
      if (r.ok) {
        const set = await dprSettings(env, DEF);
        if (!set.firstMonth || date.slice(0, 7) < set.firstMonth) { const sf = await read(env, 'settings.json'); await write(env, 'settings.json', { ...(sf.data || {}), firstMonth: date.slice(0, 7) }, sf.sha, 'DPR first month'); }
        return { ok: true, at };
      }
      if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
    }
    throw new Error('The server is busy. Please try again.');
  }
  if (b.action === 'dpr_delete') {
    if (me.role !== 'admin') throw new Error('Admin access only.');
    const date = String(b.date); if (!DATE_RE.test(date)) throw new Error('Choose a valid date.');
    const path = 'data/' + date.slice(0, 7) + '.json';
    for (let i = 0; i < 4; i++) {
      const f = await read(env, path); if (!f.data || !f.data.days || !f.data.days[date]) return { ok: true };
      delete f.data.days[date]; const r = await write(env, path, f.data, f.sha, 'DPR delete ' + date + ' by ' + me.user);
      if (r.ok) return { ok: true }; if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
    }
    throw new Error('The server is busy. Please try again.');
  }
  if (b.action === 'dpr_settings_save') {
    if (me.role !== 'admin') throw new Error('Admin access only.');
    const c = b.settings || {}, num = (x, lo, hi, nm) => { const y = Number(x); if (!Number.isFinite(y) || y < lo || y > hi) throw new Error('Check ' + nm + '.'); return y; };
    const out = cw ? { dailyCapacity: num(c.dailyCapacity, 0, 1e7, 'the raw coal capacity'), standardMinutes: num(c.standardMinutes, 1, 1440, 'the standard running minutes'), processLossPct: num(c.processLossPct, 0, 100, 'the process loss'), magnetiteFactor: num(c.magnetiteFactor, 0, 1000, 'the magnetite factor') }
      : { annualCapacity: num(c.annualCapacity, 1, 1e8, 'the annual capacity'), steamCapacity: num(c.steamCapacity, 1, 1e5, 'the steam capacity'), standardMinutes: num(c.standardMinutes, 1, 1440, 'the standard running minutes'), beltResetMonthly: !!c.beltResetMonthly };
    for (let i = 0; i < 4; i++) {
      const f = await read(env, 'settings.json'), r = await write(env, 'settings.json', { ...(f.data || {}), ...out }, f.sha, 'DPR settings by ' + me.user);
      if (r.ok) return { ok: true, settings: { ...DEF, ...(f.data || {}), ...out } }; if (r.status !== 409 && r.status !== 422) throw new Error('GitHub write failed: ' + r.status);
    }
    throw new Error('The server is busy. Please try again.');
  }
  throw new Error('Unknown action');
}
// ---------- Login log: logs/login-YYYY-MM-DD.json at the top of the data repo, one file per day (Indian date), newest entry last. Passwords are never written. ----------
async function logLogin(env, entry) {
  try {
    const ist = new Date(Date.now() + 19800000).toISOString(), path = 'logs/login-' + ist.slice(0, 10) + '.json', E = { ...env, F: '' };
    entry = { ist: ist.slice(0, 19).replace('T', ' '), t: new Date().toISOString(), ...entry };
    for (let i = 0; i < 5; i++) {
      const f = await read(E, path), list = Array.isArray(f.data) ? f.data : [];
      if (list.length >= 3000) return;                        // safety limit per day
      list.push(entry);
      const r = await write(E, path, list, f.sha, 'login log ' + ist.slice(0, 10));
      if (r.ok) return;
      if (r.status !== 409 && r.status !== 422) return;
    }
  } catch (_) { /* the log must never stop a sign-in */ }
}
async function loginLogged(env, b, req, ctx) {
  const clean = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const h = req && req.headers, base = { plant: clean(b.plant, 40), section: clean(b.section, 20), user: clean(b.username, 40),
    ip: h ? clean(h.get('CF-Connecting-IP'), 45) : '', country: req && req.cf ? clean(req.cf.country, 4) : '', ua: h ? clean(h.get('User-Agent'), 140) : '' };
  const put = e => { const p = logLogin(env, { ...base, ...e }); if (ctx && ctx.waitUntil) ctx.waitUntil(p); return p; };
  try {
    const r = await login(env, b.plant || '', b.section || '', b.username, b.password, base.ip, b.remember === true);
    if (!r.choices) put({ result: 'success', role: r.role, unit: r.unit, mustChange: !!r.mustChange });
    return r;
  } catch (x) {
    if (x && x.why === 'unknown user') console.log('failed sign-in, unknown user', base.ip);   // Cloudflare log only
    else if (x && x.why) put({ result: 'failed', reason: x.why });
    throw x;
  }
}
const HOD_READ = ['mat_load', 'mat_log', 'load', 'range', 'history', 'compliance_range', 'reliability_range', 'order_detail', 'notif_list', 'dpr_load'];   // what an HOD may ask for
async function handle(env, b, req, ctx) {
  if (b.action === 'login') return loginLogged(env, b, req, ctx);
  let me = await who(env, b.token);
  if (!me.unit && me.key !== 'super') throw new Error('Session expired. Please sign in again.');
  const acct = (await accounts(env, await getStore(env), me.m ? 'mgmt' : me.key))[me.user];     // removed, reset or edited users are signed out
  if (!acct || ((acct.rec && acct.rec.at) || '') !== me.v || (me.m && !(acct.plants || []).includes(me.key.split(':')[0]))) throw new Error('Session expired. Please sign in again.');
  if (me.key === 'super') return superHandle(env, b, me);
  if (me.role === 'hod' && b.action === 'profile_get') {          // own profile of an HOD or Division Head
    const unit = UNITS[me.key.split(':')[0] + ':ops'], saved = acct.rec && acct.rec.profile;
    return { user: me.user, role: me.m ? acct.role : 'hod', profile: saved || (unit && (await profilesOf({ ...env, F: folderOf(env, unit) }))[me.user]) || {} };
  }
  if (me.m && b.action === 'select_plant') return mgmtSession(env, me.user, acct, String(b.plant), false, me.l);
  if (me.mc && b.action !== 'change_password') throw new Error('Please change your password first.');
  env = { ...env, F: me.m ? '' : folderOf(env, me.unit) };
  if (me.role === 'mgmt' && me.unit.type !== 'ops' && ['closure', 'measurement', 'notif_add'].includes(b.action)) throw new Error('Management users have view-only access.');
  if (b.action === 'change_password') return changePassword(env, b, me);
  if (me.role === 'hod') {                        // HOD (a user type of the Operation section): the sections of the plant, read only, as a management user of the section asked for
    const sec = String(b.sec || ''), tu = UNITS[me.key.split(':')[0] + ':' + sec];
    if (!tu || !me.unit.hodSections || !me.unit.hodSections.includes(sec)) throw new Error('Choose a section.');
    if (!HOD_READ.includes(b.action)) throw new Error('HOD access is view only.');
    me = { ...me, unit: tu, role: 'mgmt' }; env = { ...env, F: folderOf(env, tu) };
  }
  if (me.unit.type !== 'ops' && b.action === 'dpr_load' && b.sec === 'ops') {   // Operation dashboard for the users of the other sections of the plant: read only, as a management user
    const tu = UNITS[me.key.split(':')[0] + ':ops'];
    if (!tu) throw new Error('This plant has no Operation section.');
    me = { ...me, unit: tu, role: 'mgmt' }; env = { ...env, F: folderOf(env, tu) };
  }
  if (b.action === 'admin_users') return adminUsers(env, me);
  if (b.action === 'admin_reset_password') return adminReset(env, b, me);
  // Profiles are shared across Electrical, Mechanical and Operation; each section stores its own profiles.json.
  if (b.action === 'profile_get') return profileGet(env, me);
  if (b.action === 'profile_save') return profileSave(env, b, me);
  if (me.unit.type === 'ops') return dprHandle(env, b, me);      // every file for this plant and section lives under its own folder
  if (String(b.action).startsWith('mat_')) return matHandle(env, b, me);
  if (b.action === 'notif_list') { if (!/^\d{4}-\d{2}$/.test(String(b.month))) throw new Error('Invalid month'); return { list: (await read(env, 'notifications/' + b.month + '.json')).data || [] }; }
  if (b.action === 'reliability_range') {      // read-only, every role; 31 days at most per request
    if (!DATE_RE.test(String(b.from)) || !DATE_RE.test(String(b.to))) throw new Error('Invalid date');
    const nd = Math.round((Date.parse(b.to) - Date.parse(b.from)) / 864e5) + 1;
    if (nd < 1 || nd > 31) throw new Error('Choose a period of 1 to 31 days.');
    const months = monthsBetween(b.from, b.to), breakdowns = [];
    await Promise.all(months.map(async m => { for (const x of ((await read(env, 'notifications/' + m + '.json')).data || [])) if (x.type === 'Breakdown' && x.date >= b.from && x.date <= b.to) breakdowns.push({ no: x.no, date: x.date, eq: x.eq, name: x.eqName, area: x.area, mins: Number(x.delay) || 0 }); }));
    const ex = (await readExtras(env, months)).filter(x => (x.kind === 'attention' || x.kind === 'additional') && x.due >= b.from && x.due <= b.to);
    const cl = {}; await Promise.all([...new Set(ex.map(x => x.due))].map(async d => { for (const c of ((await read(env, 'closures/' + d + '.json')).data || [])) cl[c.no] = c; }));
    const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
    const orders = ex.map(x => { const c = cl[x.no], a1 = c ? hm(c.start) : null, b1 = c ? hm(c.end) : null;
      return { no: x.no, due: x.due, eq: x.eq, name: x.name, area: x.loc, kind: x.kind, otype: x.otype || '', state: !c ? 'open' : c.action === 'Closed' ? 'closed' : 'deferred', mins: c && c.action === 'Closed' && a1 != null && b1 != null ? (b1 >= a1 ? b1 - a1 : b1 + 1440 - a1) : null }; });
    return { breakdowns, orders };
  }
  if (b.action === 'order_detail') {            // read-only, every role
    if (!DATE_RE.test(String(b.due)) || !/^[A-Za-z0-9_.-]{3,70}$/.test(String(b.no))) throw new Error('Invalid order.');
    const closure = ((await read(env, 'closures/' + b.due + '.json')).data || []).find(x => x.no === b.no) || null;
    let measurement = ((await read(env, 'measurements/' + b.due + '.json')).data || []).find(x => x.no === b.no) || null;
    if (measurement && !seeLimits(me)) {          // other users never see the limits or the criteria of reading items
      const lib = {}; for (const r of ((((await readCached(env, 'master.json')).data) || {}).library || [])) lib[r.id] = r;
      measurement = { ...measurement, items: (measurement.items || []).map(it => { if (!(lib[it.id] && lib[it.id].readReq === 'Yes')) return it; const { min, max, wmin, wmax, watch, auto, ...rest } = it; return { ...rest, criteria: '' }; }) };
    }
    const extra = (await readExtras(env, [b.due.slice(0, 7)])).find(x => x.no === b.no) || null;
    return { closure, measurement, extra };
  }
  if (b.action === 'limit_check') {              // for the checklist of users who cannot see limits: which reading items have no limit on this equipment
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, 100).map(String) : [], eq = String(b.eq || '').slice(0, 40), lm = (await read(env, 'limits.json')).data, missing = [], manual = [];
    for (const id of ids) if (!limitFor(lm, eq, id)) (lm && lm.requireLimits === true ? missing : manual).push(id);
    return { missing, manual };
  }
  if (b.action === 'notif_add') return addNotif(env, b.rec, me);
  if (b.action === 'order_add') return addAdditional(env, b.rec, me);       // every role, including Management
  if (['load', 'history'].includes(b.action) && !DATE_RE.test(String(b.date))) throw new Error('Invalid date');
  if (['closure', 'measurement'].includes(b.action) && !DATE_RE.test(String(b.rec && b.rec.due))) throw new Error('Invalid date');
  if (b.action === 'load') {
    let m = (await read(env, 'master.json')).data;
    if (!m && me.unit.blank) m = { settings: { freqs: ['Daily', 'Weekly', 'Fortnightly', 'Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'], intervals: [1, 7, 14, 30, 90, 180, 365], defaultStart: '2026-01-01' }, types: [], areas: {}, ticks: {}, equipment: [], library: [] };
    if (!m) throw new Error((env.F || '') + 'master.json not found in repo "' + env.GH_REPO + '". Check GH_REPO, that master.json is in the repo root, and that the token has access to this repo.');
    return { master: seeLimits(me) ? m : hideCriteria(m), limits: seeLimits(me) ? ((await readCached(env, 'limits.json')).data || null) : null, closures: (await read(env, 'closures/' + b.date + '.json')).data || [], measurements: ((await read(env, 'measurements/' + b.date + '.json')).data || []).map(x => ({ no: x.no })),
      names: Object.fromEntries(Object.entries(await profilesOf(env)).filter(([, v]) => v && v.name).map(([k, v]) => [k, v.name])),
      extras: await readExtras(env, monthsBetween(isoDay(Date.parse(b.date) - 14 * 864e5), isoDay(Date.parse(b.date) + 7 * 864e5))) };
  }
  if (b.action === 'range') {         // closures and saved checklists for a past period (max 14 days = 28 GitHub reads, within the free plan limit)
    if (!DATE_RE.test(String(b.from)) || !DATE_RE.test(String(b.to))) throw new Error('Invalid date');
    const days = []; for (let t = Date.parse(b.from); t <= Date.parse(b.to); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
    if (!days.length || days.length > 14) throw new Error('Choose a period of 1 to 14 days.');
    const cl = [], ms = [];
    await Promise.all(days.map(async d => {
      cl.push(...((await read(env, 'closures/' + d + '.json')).data || []));
      ms.push(...((await read(env, 'measurements/' + d + '.json')).data || []).map(x => ({ no: x.no })));
    }));
    return { closures: cl, measurements: ms };
  }
  if (b.action === 'closure') return addRecord(env, 'closures', b.rec, me);
  if (b.action === 'measurement') return addRecord(env, 'measurements', b.rec, me);
  if (b.action === 'history' || b.action === 'compliance_range') {      // read-only: administrator and management
    if (me.role !== 'admin' && me.role !== 'mgmt') throw new Error('Admin or management access only.');
    if (b.action === 'history') return { closures: (await read(env, 'closures/' + b.date + '.json')).data || [], measurements: (await read(env, 'measurements/' + b.date + '.json')).data || [] };
    if (!DATE_RE.test(String(b.from)) || !DATE_RE.test(String(b.to))) throw new Error('Invalid date');
    const days = []; for (let t = Date.parse(b.from); t <= Date.parse(b.to); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
    if (!days.length || days.length > 31) throw new Error('Choose a period of 1 to 31 days.');       // 31 reads, under the Worker limit of 50 per request
    const cl = [];
    await Promise.all(days.map(async d => { for (const x of ((await read(env, 'closures/' + d + '.json')).data || [])) cl.push({ no: x.no, due: x.due, action: x.action, on: x.on }); }));
    const ex = (await readExtras(env, monthsBetween(b.from, b.to))).filter(x => x.due >= b.from && x.due <= b.to).map(x => ({ no: x.no, due: x.due, kind: x.kind }));
    return { closures: cl, extras: ex };
  }
  if (me.role !== 'admin') throw new Error('Admin access only.');
  if (b.action === 'history') return { closures: (await read(env, 'closures/' + b.date + '.json')).data || [], measurements: (await read(env, 'measurements/' + b.date + '.json')).data || [] };
  if (b.action === 'limits_get') return { limits: (await read(env, 'limits.json')).data || null };
  if (b.action === 'limits_save') return saveLimits(env, b, me);
  if (b.action === 'master') {
    if (!b.master || !Array.isArray(b.master.equipment)) throw new Error('Invalid data');
    const r = await write(env, 'master.json', b.master, (await read(env, 'master.json')).sha, 'master by ' + me.user);
    if (!r.ok) throw new Error('GitHub write failed: ' + r.status); return { ok: true };
  }
  throw new Error('Unknown action');
}
async function route(req, env, ctx) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
    const out = o => new Response(JSON.stringify(o), { headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method === 'GET') return out({ ok: true, status: 'running' });
    try { return out(await handle(env, await req.json(), req, ctx)); } catch (x) { return out({ error: String(x.message || x) }); }
  }
export default {          // always answer in JSON, even if something unexpected fails
  async fetch(req, env, ctx) {
    try { return await route(req, env, ctx); }
    catch (x) { return new Response(JSON.stringify({ error: String(x.message || x) }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }); }
  }
};