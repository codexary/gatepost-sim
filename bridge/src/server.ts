import net from 'node:net';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { hello, Lines } from './protocol.js';
import { Model } from './state.js';
import { action, socketHealth } from './docker.js';
const port = Number(process.env.PORT || 8080),
  devicePort = Number(process.env.DEVICE_PORT || 7600);
const webRoot = process.env.WEB_ROOT || path.resolve('web/dist');
const tickets = (
  process.env.TICKET_FILE && fs.existsSync(process.env.TICKET_FILE)
    ? fs.readFileSync(process.env.TICKET_FILE, 'utf8')
    : ''
)
  .split(/\r?\n/)
  .filter(Boolean);
const gateIds = (process.env.GATE_SERVICES || 'gate1,gate2,gate3,gate4').split(',');
const clients = new Set<WebSocket>();
let docker = { ok: false, message: 'Checking Docker socket' };
void socketHealth().then((result) => {
  docker = result;
  if (!result.ok) console.error(`Docker socket unavailable: ${result.message}`);
  publish();
});
function publish() {
  const data = JSON.stringify({ type: 'snapshot', ...model.snapshot(), tickets, docker });
  for (const ws of clients) if (ws.readyState === WebSocket.OPEN) ws.send(data);
}
const model = new Model(publish, Number(process.env.AUTO_PASS_MS || 0));
for (const id of gateIds) model.gate(id);
net
  .createServer((socket) => {
    const lines = new Lines();
    let identity: ReturnType<typeof hello> = null;
    socket.on('data', (chunk) =>
      lines.feed(
        Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk),
        (line) => {
          if (!identity) {
            const parsed = hello(line);
            if (!parsed || !gateIds.includes(parsed.gate)) {
              model.log('?', 'ignored', line);
              socket.destroy();
              return;
            }
            identity = parsed;
            model.attach(parsed.gate, parsed.role, socket);
            model.log(parsed.gate, 'received', line);
            return;
          }
          if (identity.role === 'outputs') model.receive(identity.gate, line);
          else model.log(identity.gate, 'ignored', line);
        },
        (reason) => model.log(identity?.gate || '?', 'ignored', reason),
      ),
    );
    socket.on('close', () => {
      if (identity) model.detach(identity.gate, identity.role, socket);
    });
  })
  .listen(devicePort, '0.0.0.0');
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res
      .writeHead(docker.ok ? 200 : 503, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ ok: docker.ok, docker }));
    return;
  }
  const name = req.url === '/' ? '/index.html' : decodeURIComponent((req.url || '').split('?')[0]);
  const file = path.resolve(webRoot, '.' + name);
  if (!file.startsWith(path.resolve(webRoot) + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
      .end(data);
  });
});
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ type: 'snapshot', ...model.snapshot(), tickets, docker }));
  ws.on('close', () => clients.delete(ws));
  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'scan' && typeof msg.gate === 'string' && typeof msg.barcode === 'string')
        model.scan(msg.gate, msg.barcode);
      else if (
        msg.type === 'simultaneous' &&
        Array.isArray(msg.gates) &&
        typeof msg.barcode === 'string'
      ) {
        for (const id of msg.gates) model.scan(id, msg.barcode);
      } else if (
        msg.type === 'burst' &&
        Number.isInteger(msg.count) &&
        msg.count > 0 &&
        msg.count <= 200 &&
        Number.isInteger(msg.intervalMs) &&
        msg.intervalMs >= 0 &&
        msg.intervalMs <= 5000
      ) {
        for (let i = 0; i < msg.count; i++)
          setTimeout(() => {
            try {
              model.scan(gateIds[i % gateIds.length], tickets[i % tickets.length]);
            } catch {}
          }, i * msg.intervalMs);
      } else if (msg.type === 'pass' && typeof msg.gate === 'string') model.pass(msg.gate);
      else if (
        (msg.type === 'power' || msg.type === 'network') &&
        typeof msg.gate === 'string' &&
        typeof msg.on === 'boolean'
      ) {
        await action(msg.gate, msg.type, msg.on);
        model.log(msg.gate, 'action', `${msg.type} ${msg.on ? 'on' : 'off'}`);
        if (msg.type === 'power') model.setPower(msg.gate, msg.on);
        else model.setNetwork(msg.gate, msg.on);
      } else throw new Error('Invalid message');
    } catch (error) {
      console.error('Bridge action failed:', error);
      model.log('?', 'error', String(error));
      ws.send(JSON.stringify({ type: 'error', message: String(error) }));
    }
  });
});
server.listen(port, '0.0.0.0');
