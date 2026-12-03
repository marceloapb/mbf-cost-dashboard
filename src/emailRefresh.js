'use strict';

const { randomUUID } = require('node:crypto');
const { InvokeCommand, LambdaClient } = require('@aws-sdk/client-lambda');
const emailStore = require('./emailStore');
const { runScan } = require('./emailPipeline');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });

async function refreshEmailList(trigger) {
  const fn = process.env.SELF_FUNCTION_NAME;
  if (!fn) throw new Error('Função assíncrona de e-mails não configurada');
  const owner = randomUUID();
  if (!await emailStore.tryStartScan(owner)) return false;
  try {
    const result = await lambda.send(new InvokeCommand({
      FunctionName: fn,
      InvocationType: 'Event',
      Payload: Buffer.from(JSON.stringify({ source: 'on-demand-email-scan', trigger, owner })),
    }));
    if (result.StatusCode !== 202) throw new Error('Verificação de e-mails não foi enfileirada');
    return true;
  } catch (error) {
    await emailStore.finishScan(owner, 0);
    throw error;
  }
}

async function runEmailRefresh({ owner, trigger }) {
  if (typeof owner !== 'string' || !owner || !await emailStore.claimScan(owner)) return;
  try {
    return await runScan({ trigger });
  } finally {
    await emailStore.finishScan(owner);
  }
}

module.exports = { refreshEmailList, runEmailRefresh };
