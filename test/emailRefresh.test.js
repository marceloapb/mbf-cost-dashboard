const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

function fixture({ invoke = async () => ({ StatusCode: 202 }), scan = async () => {} } = {}) {
  let reservation;
  const invocations = [];
  const scans = [];
  const module = { exports: {} };
  const imports = {
    'node:crypto': require('node:crypto'),
    '@aws-sdk/client-lambda': {
      InvokeCommand: class { constructor(input) { this.input = input; } },
      LambdaClient: class {
        async send({ input }) {
          invocations.push(JSON.parse(input.Payload.toString()));
          assert.equal(input.InvocationType, 'Event');
          return invoke();
        }
      },
    },
    './emailStore': {
      async tryStartScan(owner) {
        if (reservation) return false;
        reservation = { owner };
        return true;
      },
      async claimScan(owner) {
        if (reservation?.owner !== owner || reservation.running) return false;
        reservation.running = true;
        return true;
      },
      async finishScan(owner) {
        if (reservation?.owner === owner) reservation = null;
      },
    },
    './emailPipeline': {
      async runScan(opts) { scans.push(opts.trigger); return scan(); },
    },
  };
  runInNewContext(readFileSync(join(__dirname, '../src/emailRefresh.js'), 'utf8'), {
    module, Buffer, process: { env: { SELF_FUNCTION_NAME: 'fake-lambda' } },
    require(name) { return imports[name]; },
  });
  return { ...module.exports, invocations, scans };
}

test('abertura e clique manual simultâneos disparam um único scan em segundo plano', async () => {
  const f = fixture();
  const results = await Promise.all([f.refreshEmailList('abertura'), f.refreshEmailList('manual')]);
  assert.deepEqual(results, [true, false]);
  assert.equal(f.invocations.length, 1);
  assert.deepEqual(f.scans, []);
  const [event] = f.invocations;
  await Promise.all([f.runEmailRefresh(event), f.runEmailRefresh(event)]);
  assert.deepEqual(f.scans, ['abertura']);
});

test('falha ao enfileirar libera nova tentativa', async () => {
  let calls = 0;
  const f = fixture({ invoke: async () => ({ StatusCode: ++calls === 1 ? 500 : 202 }) });
  await assert.rejects(f.refreshEmailList('abertura'), /não foi enfileirada/);
  assert.equal(await f.refreshEmailList('manual'), true);
});

test('falha no IMAP libera uma nova execução e reentrega do evento antigo é ignorada', async () => {
  const f = fixture({ scan: async () => { throw new Error('IMAP indisponível'); } });
  await f.refreshEmailList('abertura');
  const [old] = f.invocations;
  await assert.rejects(f.runEmailRefresh(old), /IMAP indisponível/);
  await f.refreshEmailList('manual');
  await f.runEmailRefresh(old);
  assert.deepEqual(f.scans, ['abertura']);
});
