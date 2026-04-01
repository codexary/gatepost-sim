import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
type Gate = {
  id: string;
  scanner: boolean;
  outputs: boolean;
  powered: boolean;
  network: boolean;
  light: 'GREEN' | 'RED' | 'OFF';
  netLed: 'ON' | 'OFF';
  relayUntil: number;
};
type Entry = { at: string; gate: string; direction: string; line: string };
type Snapshot = {
  gates: Gate[];
  events: Entry[];
  tickets: string[];
  docker: { ok: boolean; message: string };
};
export function Lane({ gate, send }: { gate: Gate; send: (message: object) => void }) {
  const [barcode, setBarcode] = useState('');
  const open = gate.relayUntil > Date.now();
  return (
    <section className="lane" aria-label={`${gate.id} lane`}>
      <header>
        <h2>{gate.id.toUpperCase()}</h2>
        <span className="status">
          {gate.powered ? (gate.scanner || gate.outputs ? 'Powered' : 'Stopped') : 'Power off'}
        </span>
        <span className="status">Network cable {gate.network ? 'plugged' : 'unplugged'}</span>
      </header>
      <div className="device-status">
        <span>Scanner: {gate.scanner ? 'connected' : 'down'}</span>
        <span>Outputs: {gate.outputs ? 'connected' : 'down'}</span>
      </div>
      <div className="scene" role="group" aria-label="Gate hardware">
        <div className="lights">
          <span
            role="img"
            className={`bulb green ${gate.light === 'GREEN' ? 'lit' : ''}`}
            aria-label={`Green light ${gate.light === 'GREEN' ? 'on' : 'off'}`}
          />
          <span
            role="img"
            className={`bulb red ${gate.light === 'RED' ? 'lit' : ''}`}
            aria-label={`Red light ${gate.light === 'RED' ? 'on' : 'off'}`}
          />
          <span
            role="img"
            className={`bulb blue ${gate.netLed === 'ON' ? 'lit' : ''}`}
            aria-label={`Network LED ${gate.netLed === 'ON' ? 'on' : 'off'}`}
          />
        </div>
        <button
          className={`turnstile ${open ? 'open' : ''}`}
          disabled={!open}
          onClick={() => send({ type: 'pass', gate: gate.id })}
          aria-label={`${open ? 'Walk through' : 'Locked'} ${gate.id} turnstile`}
        >
          <span className="arm" aria-hidden="true" />
          <span className="turnstile-label">{open ? 'Walk through' : 'Locked'}</span>
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send({ type: 'scan', gate: gate.id, barcode });
          setBarcode('');
        }}
      >
        <label htmlFor={`barcode-${gate.id}`}>Barcode</label>
        <div className="scan-field">
          <input
            id={`barcode-${gate.id}`}
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="GP-000000000000"
          />
          <button disabled={!gate.scanner || !barcode}>Scan</button>
        </div>
      </form>
      <div className="controls">
        <button onClick={() => send({ type: 'network', gate: gate.id, on: !gate.network })}>
          {gate.network ? 'Unplug network' : 'Plug network'}
        </button>
        <button onClick={() => send({ type: 'power', gate: gate.id, on: !gate.powered })}>
          {gate.powered ? 'Cut power' : 'Restore power'}
        </button>
      </div>
    </section>
  );
}
export function App() {
  const [state, setState] = useState<Snapshot>({
    gates: [],
    events: [],
    tickets: [],
    docker: { ok: false, message: 'Checking Docker socket' },
  });
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState('all');
  const [barcode, setBarcode] = useState('');
  const [count, setCount] = useState(10);
  const [rate, setRate] = useState(5);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState<WebSocket | null>(null);
  useEffect(() => {
    let active = true;
    let ws: WebSocket;
    function connect() {
      ws = new WebSocket(`ws://${location.host}/ws`);
      ws.onopen = () => {
        setSocket(ws);
        setConnected(true);
      };
      ws.onclose = () => {
        setConnected(false);
        if (active) setTimeout(connect, 1000);
      };
      ws.onmessage = (e) => {
        const message = JSON.parse(e.data);
        if (message.type === 'snapshot') setState(message);
        if (message.type === 'error') setError(message.message);
      };
    }
    connect();
    return () => {
      active = false;
      ws?.close();
    };
  }, []);
  const send = (message: object) => {
    setError('');
    socket?.send(JSON.stringify(message));
  };
  return (
    <main>
      <div className="top">
        <div>
          <p className="eyebrow">ELSWORNE · VENUE LAB</p>
          <h1>Entrance control</h1>
          <p className="intro">
            A live view of the scanner, turnstile, lights and network at each gate.
          </p>
        </div>
        <div className="header-status">
          <span className={`bridge-state ${connected ? 'online' : ''}`}>
            Bridge {connected ? 'connected' : 'disconnected'}
          </span>
          <span role="status" title={state.docker.message}>
            Docker: {state.docker.ok ? 'available' : connected ? 'unavailable' : 'checking'}
          </span>
        </div>
      </div>
      <div className="layout">
        <div>
          <div className="section-head">
            <h2>Gate lanes</h2>
            <span>
              {state.gates.filter((g) => g.scanner && g.outputs).length} / {state.gates.length}{' '}
              devices connected
            </span>
          </div>
          <div className="lanes">
            {state.gates.map((g) => (
              <Lane key={g.id} gate={g} send={send} />
            ))}
          </div>
          <section className="panel scenarios">
            <h2>Scenario controls</h2>
            <div className="scenario-row">
              <label htmlFor="scenario-barcode">Barcode</label>
              <input
                id="scenario-barcode"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="GP-000000000001"
              />
              <button
                disabled={!barcode.trim()}
                onClick={() =>
                  send({
                    type: 'simultaneous',
                    gates: state.gates.slice(0, 2).map((g) => g.id),
                    barcode,
                  })
                }
              >
                Two gates at once
              </button>
              <button
                disabled={!barcode.trim()}
                onClick={() =>
                  send({ type: 'simultaneous', gates: state.gates.map((g) => g.id), barcode })
                }
              >
                All gates at once
              </button>
              <button
                disabled={!barcode.trim()}
                onClick={() => send({ type: 'scan', gate: state.gates[0]?.id, barcode })}
              >
                Scan again
              </button>
            </div>
            <div className="scenario-row">
              <label htmlFor="burst-count">Burst scans</label>
              <input
                id="burst-count"
                type="number"
                min="1"
                max="200"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              />
              <label htmlFor="burst-rate">Scans / second</label>
              <input
                id="burst-rate"
                type="number"
                min="1"
                max="100"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
              <button
                disabled={!barcode.trim()}
                onClick={() => send({ type: 'burst', count, intervalMs: Math.round(1000 / rate) })}
              >
                Start burst
              </button>
            </div>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </section>
        </div>
        <aside>
          <section className="panel tickets">
            <h2>Synthetic tickets</h2>
            <p>Choose a ticket to scan it at Gate 1.</p>
            <div className="ticket-list">
              {[...state.tickets.slice(0, 10), 'GP-INVALID-0000', 'NOT-A-TICKET'].map((ticket) => (
                <button
                  key={ticket}
                  onClick={() => {
                    setBarcode(ticket);
                    send({ type: 'scan', gate: 'gate1', barcode: ticket });
                  }}
                >
                  {ticket}
                </button>
              ))}
            </div>
          </section>
          <section className="panel event-panel">
            <div className="event-head">
              <h2>Device events</h2>
              <label htmlFor="event-filter">Gate</label>
              <select id="event-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All gates</option>
                {state.gates.map((g) => (
                  <option key={g.id}>{g.id}</option>
                ))}
              </select>
            </div>
            <ol className="events" aria-live="polite" tabIndex={0}>
              {state.events
                .filter((e) => filter === 'all' || e.gate === filter)
                .slice(-100)
                .reverse()
                .map((event, i) => (
                  <li key={`${event.at}-${i}`}>
                    <time>{new Date(event.at).toLocaleTimeString()}</time>
                    <strong>{event.gate}</strong>
                    <span>{event.direction}</span>
                    <code>{event.line}</code>
                  </li>
                ))}
            </ol>
          </section>
        </aside>
      </div>
    </main>
  );
}
if (document.getElementById('root'))
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
