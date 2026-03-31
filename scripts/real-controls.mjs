import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import WebSocket from '../bridge/node_modules/ws/index.js';

const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const container = (service) =>
  docker(
    'ps',
    '-aq',
    '--filter',
    'label=com.docker.compose.project=gatepost-sim-devices',
    '--filter',
    `label=com.docker.compose.service=${service}`,
  );
const networks = (id) =>
  JSON.parse(docker('inspect', '-f', '{{json .NetworkSettings.Networks}}', id));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(label, check, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) {
      console.log(`PASS ${label}`);
      return;
    }
    await wait(250);
  }
  throw new Error(`Timed out: ${label}`);
}
const ws = new WebSocket('ws://127.0.0.1:28080/ws');
let snapshot;
const errors = [];
ws.on('message', (raw) => {
  const message = JSON.parse(raw);
  if (message.type === 'snapshot') snapshot = message;
  if (message.type === 'error') errors.push(message.message);
});
await new Promise((resolve, reject) => {
  ws.once('open', resolve);
  ws.once('error', reject);
});
const gate = (id) => snapshot?.gates.find((item) => item.id === id);
const send = (message) => ws.send(JSON.stringify(message));
try {
  await until('Docker socket accessible', () => snapshot?.docker.ok);
  const gate2Id = container('gate2');
  const gate3Id = container('gate3');
  const hubId = container('gate-hub');
  const venue = 'gatepost-sim-devices_venue';
  await until('gate2 scanner connected', () => gate('gate2')?.scanner);
  const offlineTicket = 'GP-000000000020';
  const hubBefore = docker('logs', hubId);
  send({ type: 'network', gate: 'gate2', on: false });
  await until('gate2 left venue network', () => !(venue in networks(gate2Id)));
  await until('gate2 cable unplugged on page snapshot', () => gate('gate2')?.network === false);
  send({ type: 'scan', gate: 'gate2', barcode: offlineTicket });
  await until('gate2 network LED off after hub check', () => gate('gate2')?.netLed === 'OFF');
  await until('gate2 decided offline scan locally', () => gate('gate2')?.light === 'GREEN');
  assert(!docker('logs', hubId).slice(hubBefore.length).includes(`SCAN ${offlineTicket}`));
  console.log('PASS hub did not see offline ticket');
  send({ type: 'network', gate: 'gate2', on: true });
  await until('gate2 rejoined venue network', () => venue in networks(gate2Id));
  for (let i = 21; i < 31 && gate('gate2')?.netLed !== 'ON'; i++) {
    await wait(1200);
    send({ type: 'scan', gate: 'gate2', barcode: `GP-${String(i).padStart(12, '0')}` });
    await wait(900);
  }
  if (gate('gate2')?.netLed !== 'ON') {
    console.error('gate2 logs:', docker('logs', gate2Id));
    console.error('hub logs:', docker('logs', hubId));
    console.error('bridge logs:', docker('logs', container('bridge')));
    throw new Error('gate2 network LED stayed off after reconnect');
  }
  console.log('PASS gate2 network LED on after reconnect');
  send({ type: 'power', gate: 'gate3', on: false });
  await until(
    'gate3 power cut',
    () => docker('inspect', '-f', '{{.State.Running}}', gate3Id) === 'false',
  );
  send({ type: 'power', gate: 'gate3', on: true });
  await until(
    'gate3 running after power restore',
    () => docker('inspect', '-f', '{{.State.Running}}', gate3Id) === 'true',
  );
  await until('gate3 device reconnected', () => gate('gate3')?.scanner && gate('gate3')?.outputs);
  assert.deepEqual(errors, []);
  console.log('PASS no bridge action errors');
} finally {
  ws.close();
}
