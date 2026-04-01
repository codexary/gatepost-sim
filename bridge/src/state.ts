import type { Socket } from 'node:net';
import { output, scanLine, type Role } from './protocol.js';
export type Gate = {
  id: string;
  scanner: boolean;
  outputs: boolean;
  powered: boolean;
  network: boolean;
  light: 'GREEN' | 'RED' | 'OFF';
  netLed: 'ON' | 'OFF';
  relayUntil: number;
};
export type Event = { seq: number; at: string; gate: string; direction: string; line: string };
export class Model {
  gates = new Map<string, Gate>();
  sockets = new Map<string, Socket>();
  events: Event[] = [];
  private sequence = 0;
  constructor(
    public publish: () => void,
    public autoPassMs: number = 0,
  ) {}
  gate(id: string) {
    let g = this.gates.get(id);
    if (!g) {
      g = {
        id,
        scanner: false,
        outputs: false,
        powered: true,
        network: true,
        light: 'OFF',
        netLed: 'OFF',
        relayUntil: 0,
      };
      this.gates.set(id, g);
    }
    return g;
  }
  log(gate: string, direction: string, line: string) {
    this.events.push({ seq: ++this.sequence, at: new Date().toISOString(), gate, direction, line });
    if (this.events.length > 500) this.events.shift();
    this.publish();
  }
  attach(id: string, role: Role, socket: Socket) {
    const key = `${id}:${role}`;
    this.sockets.get(key)?.destroy();
    this.sockets.set(key, socket);
    const g = this.gate(id);
    g[role] = true;
    g.powered = true;
    this.publish();
  }
  detach(id: string, role: Role, socket: Socket) {
    const key = `${id}:${role}`;
    if (this.sockets.get(key) !== socket) return;
    this.sockets.delete(key);
    const g = this.gate(id);
    g[role] = false;
    if (role === 'outputs') {
      g.light = 'OFF';
      g.netLed = 'OFF';
      g.relayUntil = 0;
    }
    this.publish();
  }
  receive(id: string, line: string) {
    const g = this.gate(id);
    const parsed = output(line);
    this.log(id, 'received', line);
    if (!parsed) {
      this.log(id, 'ignored', line);
      return;
    }
    if (parsed.kind === 'light') {
      g.light = parsed.value;
      if (parsed.value !== 'OFF')
        this.log(
          id,
          'decision',
          `${g.netLed === 'ON' ? 'HUB' : 'LOCAL'} ${parsed.value === 'GREEN' ? 'ACCEPT' : 'REJECT'}`,
        );
    } else if (parsed.kind === 'net') g.netLed = parsed.value;
    else {
      g.relayUntil = Date.now() + parsed.ms;
      setTimeout(() => {
        if (g.relayUntil <= Date.now()) {
          g.relayUntil = 0;
          this.publish();
        }
      }, parsed.ms + 5);
      if (this.autoPassMs > 0)
        setTimeout(() => {
          if (g.relayUntil > Date.now()) this.pass(id);
        }, this.autoPassMs);
    }
    this.publish();
  }
  scan(id: string, barcode: string) {
    const socket = this.sockets.get(`${id}:scanner`);
    if (!socket || socket.destroyed) throw new Error(`${id} scanner disconnected`);
    const line = scanLine(barcode);
    socket.write(line);
    this.log(id, 'sent', line.trimEnd());
  }
  pass(id: string) {
    const g = this.gate(id);
    if (g.relayUntil <= Date.now()) throw new Error('Turnstile locked');
    const socket = this.sockets.get(`${id}:outputs`);
    if (!socket || socket.destroyed) throw new Error('Outputs disconnected');
    socket.write('PASSED\n');
    g.relayUntil = 0;
    this.log(id, 'sent', 'PASSED');
    this.publish();
  }
  snapshot() {
    return { gates: [...this.gates.values()], events: this.events };
  }
  setPower(id: string, powered: boolean) {
    const g = this.gate(id);
    g.powered = powered;
    if (!powered) {
      g.light = 'OFF';
      g.netLed = 'OFF';
      g.relayUntil = 0;
    }
    this.publish();
  }
  setNetwork(id: string, network: boolean) {
    this.gate(id).network = network;
    this.publish();
  }
}
