import { afterEach, expect, it, vi } from 'vitest';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { allowed } from '../src/docker.js';

const servers: http.Server[] = [];
const directories: string[] = [];
afterEach(async () => {
  await Promise.all(
    servers.splice(0).map((server) => new Promise<void>((done) => server.close(() => done()))),
  );
  for (const directory of directories.splice(0))
    fs.rmSync(directory, { recursive: true, force: true });
  delete process.env.DOCKER_SOCKET;
  vi.resetModules();
});

it('guards project, service and requested gate', () => {
  const labels = {
    'com.docker.compose.project': 'gatepost-sim-devices',
    'com.docker.compose.service': 'gate1',
  };
  expect(allowed(labels, 'gate1')).toBe(true);
  expect(allowed(labels, 'gate2')).toBe(false);
  expect(allowed({ ...labels, 'com.docker.compose.project': 'foreign' }, 'gate1')).toBe(false);
});

it('checks inspected labels before a Docker action on a Unix socket', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gatepost-docker-test-'));
  directories.push(directory);
  const socket = path.join(directory, 'docker.sock');
  process.env.DOCKER_SOCKET = socket;
  const calls: string[] = [];
  let projectLabel = 'foreign';
  const server = http.createServer((req, res) => {
    calls.push(`${req.method} ${req.url}`);
    res.setHeader('Content-Type', 'application/json');
    if (req.url?.startsWith('/containers/json')) res.end(JSON.stringify([{ Id: 'container-1' }]));
    else if (req.url === '/containers/container-1/json')
      res.end(
        JSON.stringify({
          Id: 'container-1',
          Config: {
            Labels: {
              'com.docker.compose.project': projectLabel,
              'com.docker.compose.service': 'gate1',
            },
          },
          NetworkSettings: { Networks: {} },
        }),
      );
    else res.writeHead(204).end();
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(socket, done));
  vi.resetModules();
  const { action } = await import('../src/docker.js');
  await expect(action('gate1', 'power', false)).rejects.toThrow('Container labels refused');
  await expect(action('foreign-gate', 'power', false)).rejects.toThrow('Service not allowed');
  expect(calls.some((call) => call.includes('/kill'))).toBe(false);
  projectLabel = 'gatepost-sim-devices';
  await action('gate1', 'power', false);
  expect(calls.some((call) => call === 'POST /containers/container-1/kill')).toBe(true);
});

it('reports Docker API status and message from an inaccessible socket', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gatepost-docker-test-'));
  directories.push(directory);
  const socket = path.join(directory, 'docker.sock');
  process.env.DOCKER_SOCKET = socket;
  const server = http.createServer((_req, res) => {
    res
      .writeHead(403, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ message: 'permission denied' }));
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(socket, done));
  vi.resetModules();
  const { action, socketHealth } = await import('../src/docker.js');
  await expect(action('gate1', 'power', false)).rejects.toThrow(
    'Docker API 403: permission denied',
  );
  await expect(socketHealth()).resolves.toEqual({
    ok: false,
    message: 'Error: Docker API 403: permission denied',
  });
});
