import { test, expect } from '@playwright/test';
import { screenshotPair } from './screenshot-pair';

type Gate = {
  id: string;
  scanner: boolean;
  outputs: boolean;
  network: boolean;
  netLed: string;
  light: string;
};
type Event = { seq: number; gate: string; direction: string; line: string };
type Snapshot = { gates: Gate[]; events: Event[] };

test('offline gate admits a ticket before the online hub admits it again', async ({ page }) => {
  let latest: Snapshot | undefined;
  page.on('websocket', (socket) =>
    socket.on('framereceived', (frame) => {
      try {
        const message = JSON.parse(String(frame.payload));
        if (message.type === 'snapshot') latest = message;
      } catch {}
    }),
  );
  const lane = (id: string) => page.getByRole('region', { name: `${id} lane` });
  const gate = (id: string) => latest?.gates.find((item) => item.id === id);
  const scan = async (id: string, barcode: string) => {
    await lane(id).getByLabel('Barcode').fill(barcode);
    await lane(id).getByRole('button', { name: 'Scan' }).click();
  };

  await page.goto('/');
  await expect
    .poll(() => latest?.gates.filter((item) => item.scanner && item.outputs).length)
    .toBe(4);
  await scan('gate1', 'GP-000000000001');
  await expect.poll(() => gate('gate1')?.netLed).toBe('ON');

  await lane('gate2').getByRole('button', { name: 'Unplug network' }).click();
  await expect.poll(() => gate('gate2')?.network).toBe(false);
  await expect.poll(() => gate('gate2')?.netLed).toBe('OFF');

  const ticket = 'GP-000000000002';
  const before = latest?.events.at(-1)?.seq ?? 0;
  await scan('gate2', ticket);
  await expect
    .poll(() =>
      latest?.events.some(
        (event) => event.seq > before && event.gate === 'gate2' && event.line === 'LOCAL ACCEPT',
      ),
    )
    .toBe(true);
  await scan('gate1', ticket);
  await expect
    .poll(() =>
      latest?.events.some(
        (event) => event.seq > before && event.gate === 'gate1' && event.line === 'HUB ACCEPT',
      ),
    )
    .toBe(true);
  expect(gate('gate1')?.light).toBe('GREEN');
  expect(gate('gate2')?.light).toBe('GREEN');
  expect(gate('gate1')?.netLed).toBe('ON');
  expect(gate('gate2')?.netLed).toBe('OFF');
  expect(gate('gate2')?.network).toBe(false);
  await page.addStyleTag({ content: '.tickets { display: none; }' });
  await expect(page.getByText('LOCAL ACCEPT')).toBeVisible();
  await expect(page.getByText('HUB ACCEPT').first()).toBeVisible();
  await screenshotPair(page, 'offline-double-admission');
  console.log(`offline double admission: ${ticket}; gate2 LOCAL ACCEPT, gate1 HUB ACCEPT`);
});
