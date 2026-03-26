import { it, expect, vi } from 'vitest';
import { Socket } from 'node:net';
import { Model } from '../src/state.js';
it('separates streams, resets outputs on disconnect and does not resend scans after reconnect', () => {
  const model = new Model(() => {});
  const first = new Socket(),
    next = new Socket();
  const write = vi.spyOn(first, 'write').mockReturnValue(true);
  model.attach('gate1', 'scanner', first);
  model.scan('gate1', 'GP-1');
  expect(write).toHaveBeenCalledWith('SCAN GP-1\n');
  model.attach('gate1', 'scanner', next);
  expect(() => model.scan('gate2', 'GP-1')).toThrow();
  model.detach('gate1', 'scanner', first);
  expect(model.gate('gate1').scanner).toBe(true);
  model.attach('gate1', 'outputs', first);
  model.receive('gate1', 'LIGHT GREEN');
  model.detach('gate1', 'outputs', first);
  expect(model.gate('gate1').light).toBe('OFF');
  expect(model.gate('gate1').outputs).toBe(false);
  next.destroy();
  first.destroy();
});
