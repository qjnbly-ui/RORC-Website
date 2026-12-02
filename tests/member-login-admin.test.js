const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(require.resolve('../api/member-login-admin'), 'utf8');

async function call(body, {
  callerType = 'Account Manager',
  member = { id: 'member', email_address: 'anthony@icloud.com', auth_user_id: 'auth_member' },
  login = { id: 'auth_member', email: 'anthony@icloud.con', email_confirmed_at: '2026-10-14', last_sign_in_at: '2026-10-14' },
  authResponses = {}
} = {}) {
  const requests = [];
  const module = { exports: {} };
  vm.runInNewContext(SOURCE, {
    module, URL, URLSearchParams, process: { env: { SUPABASE_SERVICE_ROLE_KEY: 'test' } },
    fetch: async (url, options = {}) => {
      const method = options.method || 'GET';
      requests.push({ url, method, body: options.body ? JSON.parse(options.body) : undefined });
      const reply = (status, data) => ({ ok: status < 400, status, json: async () => data, text: async () => JSON.stringify(data) });
      if (url.endsWith('/auth/v1/user')) return reply(200, { id: 'auth_caller' });
      if (url.includes('auth_user_id=eq.auth_caller')) return reply(200, [{ id: 'caller', account_type: callerType }]);
      if (url.includes('/rest/v1/account_members?') && method === 'GET') return reply(200, member ? [member] : []);
      if (url.includes('/rest/v1/account_members?') && method === 'PATCH') return reply(204, null);
      const path = new URL(url).pathname.replace('/auth/v1/', '');
      if (authResponses[`${method} ${path}`]) return reply(...authResponses[`${method} ${path}`]);
      if (path.startsWith('admin/users/') && method === 'GET') return login ? reply(200, login) : reply(404, {});
      if (path.startsWith('admin/users/') && method === 'PUT') return reply(200, { ...login, email: JSON.parse(options.body).email });
      if (path === 'invite') return reply(200, { id: 'auth_new', email: JSON.parse(options.body).email, invited_at: '2026-12-01' });
      return reply(200, {});
    }
  });
  let status, payload;
  await module.exports({ method: 'POST', headers: { authorization: 'Bearer caller' }, body }, {
    status(code) { status = code; return this; }, json(value) { payload = value; return this; }
  });
  return { status, body: payload, requests, writes: requests.filter(r => r.method !== 'GET') };
}

test('only account managers can use member login tools', async () => {
  const result = await call({ action: 'status', memberId: 'member' }, { callerType: 'Active Membership' });
  assert.equal(result.status, 403);
  assert.deepEqual(result.writes, []);
});

test('status flags a login email that differs from the member email', async () => {
  const { status, body } = await call({ action: 'status', memberId: 'member' });
  assert.equal(status, 200);
  assert.equal(body.login.loginEmail, 'anthony@icloud.con');
  assert.equal(body.login.memberEmail, 'anthony@icloud.com');
  assert.equal(body.login.emailMatches, false);
  assert.equal(body.login.confirmed, true);
});

test('fixing the login email keeps it verified and does not touch the password', async () => {
  const { status, body, writes } = await call({ action: 'syncEmail', memberId: 'member' });
  assert.equal(status, 200);
  assert.equal(body.changed, true);
  assert.equal(writes.length, 1);
  assert.ok(writes[0].url.endsWith('/auth/v1/admin/users/auth_member'));
  assert.deepEqual(writes[0].body, { email: 'anthony@icloud.com', email_confirm: true });
});

test('automatic sync after Edit leaves a deliberately different login email alone', async () => {
  const { body, writes } = await call({ action: 'syncEmail', memberId: 'member', onlyIfLoginEmail: 'old@example.com' });
  assert.equal(body.skipped, true);
  assert.deepEqual(writes, []);
});

test('automatic sync after Edit follows the profile when the login used the old email', async () => {
  const { body, writes } = await call({ action: 'syncEmail', memberId: 'member', onlyIfLoginEmail: 'Anthony@iCloud.con' });
  assert.equal(body.changed, true);
  assert.equal(writes.length, 1);
});

test('automatic sync skips members without a login', async () => {
  const { status, body } = await call({ action: 'syncEmail', memberId: 'member', onlyIfLoginEmail: 'a@b.co' }, { member: { id: 'member', email_address: 'a@b.com', auth_user_id: null }, login: null });
  assert.equal(status, 200);
  assert.equal(body.skipped, true);
});

test('changing to an email another login already uses is reported clearly', async () => {
  const { status, body } = await call({ action: 'syncEmail', memberId: 'member' }, {
    authResponses: { 'PUT admin/users/auth_member': [422, { error_code: 'email_exists', msg: 'A user with this email address has already been registered' }] }
  });
  assert.equal(status, 409);
  assert.match(body.error, /Another login already uses/);
});

test('password reset is sent to the login email, not the profile email', async () => {
  const { status, writes } = await call({ action: 'sendReset', memberId: 'member' });
  assert.equal(status, 200);
  assert.equal(writes.length, 1);
  assert.ok(writes[0].url.includes('/auth/v1/recover?redirect_to='));
  assert.equal(writes[0].body.email, 'anthony@icloud.con');
});

test('login link never creates a new user', async () => {
  const { writes } = await call({ action: 'sendLoginLink', memberId: 'member' });
  assert.ok(writes[0].url.includes('/auth/v1/otp'));
  assert.deepEqual(writes[0].body, { email: 'anthony@icloud.con', create_user: false });
});

test('rate-limited emails return a friendly message', async () => {
  const { status, body } = await call({ action: 'sendReset', memberId: 'member' }, { authResponses: { 'POST recover': [429, { msg: 'too many' }] } });
  assert.equal(status, 429);
  assert.match(body.error, /Wait a minute/);
});

test('creating a login invites the member and links only an unlinked profile', async () => {
  const { status, writes } = await call({ action: 'createLogin', memberId: 'member' }, { member: { id: 'member', email_address: ' New@Example.com ', auth_user_id: null }, login: null });
  assert.equal(status, 200);
  assert.equal(writes[0].body.email, 'new@example.com');
  assert.ok(writes[0].url.includes('/auth/v1/invite'));
  assert.ok(writes[1].url.includes('id=eq.member&auth_user_id=is.null'));
  assert.deepEqual(writes[1].body, { auth_user_id: 'auth_new' });
});

test('creating a login refuses when the member already has one', async () => {
  const { status, writes } = await call({ action: 'createLogin', memberId: 'member' });
  assert.equal(status, 409);
  assert.deepEqual(writes, []);
});
