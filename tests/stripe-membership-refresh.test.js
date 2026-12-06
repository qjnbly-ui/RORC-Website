const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sync = require('../api/_stripe-membership-sync');
process.env.STRIPE_PRICE_FULL_FACILITY_MONTHLY = 'price_full';

async function refresh({ debt = false, previous = 'none', actorType = 'Account Manager', owner = true, cancel = false, price = 'price_full', customer = 'cus_test', linkedId = 'sub_test' } = {}) {
  const writes = [];
  const module = { exports: {} };
  let cancellations = 0;
  const subscription = { id: 'sub_test', customer, status: cancel ? 'active' : 'canceled', items: { data: [{ price: { id: price } }] } };
  const stripe = {
    subscriptions: { retrieve: async () => subscription, cancel: async () => { cancellations++; return { ...subscription, status: 'canceled' }; } },
    invoices: { list: async function* () { if (debt) yield { status: 'open', amount_remaining: 2000 }; } }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../api/sync-stripe-membership'), 'utf8'), {
    module, process: { env: { SUPABASE_SERVICE_ROLE_KEY: 'test', STRIPE_SECRET_KEY: 'test', STRIPE_PRICE_OPEN_GYM_MONTHLY: 'price_open' } },
    require: name => name === 'stripe' ? () => stripe : name === './_account-scope' ? { accountMemberFilter: async () => 'id=eq.actor' } : sync,
    fetch: async (url, options = {}) => {
      const path = url.split('/rest/v1/')[1] || '';
      if (options.method) writes.push({ path, payload: JSON.parse(options.body) });
      const data = url.includes('/auth/v1/user') ? { id: 'auth' }
        : path.includes('id=eq.actor') ? [{ id: 'actor', account_id: 'account', account_type: actorType, is_billing_owner: owner }]
        : path.startsWith('account_billing?') ? [{ account_id: 'account', stripe_customer_id: 'cus_test', stripe_subscription_id: linkedId, billing_status: previous }]
        : path.startsWith('account_members?') ? [{ id: 'member', account_type: 'Active Membership' }] : [];
      return { ok: true, json: async () => data };
    }
  });
  let status, body;
  await module.exports({ method: 'POST', headers: { authorization: 'Bearer test' }, body: { accountId: 'account', ...(cancel ? { action: 'cancelOpenGym', subscriptionId: 'sub_test' } : {}) } }, {
    status(code) { status = code; return this; }, json(value) { body = value; return this; }
  });
  return { status, body, writes, cancellations, billing: writes.find(w => w.path.startsWith('account_billing?'))?.payload };
}
test('billing refresh keeps settled canceled accounts on open gym', async () => {
  const result = await refresh();
  assert.equal(result.status, 200);
  assert.equal(result.billing.billing_status, 'none');
  assert.equal(result.billing.stripe_status, 'canceled');
});
test('billing refresh cannot clear unpaid cancellation or past-due history', async () => {
  assert.equal((await refresh({ debt: true })).billing.billing_status, 'past_due');
  assert.equal((await refresh({ previous: 'past_due' })).billing.billing_status, 'past_due');
});
test('non-owner members cannot change account billing through refresh', async () => {
  const result = await refresh({ actorType: 'Active Membership', owner: false });
  assert.equal(result.status, 403);
  assert.deepEqual(result.writes, []);
});

test('managers can cancel only the matched standalone Open Gym subscription', async () => {
  const result = await refresh({ cancel: true, price: 'price_open' });
  assert.equal(result.status, 200);
  assert.equal(result.cancellations, 1);
  for (const options of [{ price: 'price_full' }, { customer: 'cus_other' }, { linkedId: 'sub_new' }, { actorType: 'Active Membership' }]) {
    const denied = await refresh({ cancel: true, price: 'price_open', ...options });
    assert.ok([403, 409].includes(denied.status));
    assert.equal(denied.cancellations, 0);
    assert.deepEqual(denied.writes, []);
  }
});
