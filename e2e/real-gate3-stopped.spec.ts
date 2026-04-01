type Gate = { id: string; scanner: boolean; outputs: boolean; netLed: string };
type Event = { seq: number; gate: string; line: string };
type Snapshot = { gates: Gate[]; events: Event[] };
import { screenshotPair } from './screenshot-pair';
import { test, expect } from '@playwright/test';
test('Gate 3 stops after an unknown barcode', async ({ page }) => {
  const snapshots: Snapshot[] = [];
  page.on('websocket', (socket) =>
    socket.on('framereceived', (frame) => {
      try {
        const msg = JSON.parse(String(frame.payload));
        if (msg.type === 'snapshot') snapshots.push(msg);
      } catch {}
    }),
  );
  await page.goto('/');
  await expect
    .poll(() => snapshots.at(-1)?.gates.filter((g: Gate) => g.scanner && g.outputs).length)
    .toBe(4);
  for (let i = 1; i <= 4; i++) {
    const lane = page.getByRole('region', { name: `gate${i} lane` });
    await lane.getByLabel('Barcode').fill(`GP-${String(i).padStart(12, '0')}`);
    await lane.getByRole('button', { name: 'Scan' }).click();
    await expect
      .poll(() =>
        snapshots
          .at(-1)
          ?.events.some((e: Event) => e.gate === `gate${i}` && e.line === 'LIGHT GREEN'),
      )
      .toBe(true);
  }
  await page
    .getByRole('region', { name: 'gate1 lane' })
    .getByLabel('Barcode')
    .fill('GP-000000000001');
  await page
    .getByRole('region', { name: 'gate1 lane' })
    .getByRole('button', { name: 'Scan' })
    .click();
  await expect
    .poll(() =>
      snapshots.at(-1)?.events.some((e: Event) => e.gate === 'gate1' && e.line === 'LIGHT RED'),
    )
    .toBe(true);
  await page.getByRole('region', { name: 'gate3 lane' }).getByLabel('Barcode').fill('UNKNOWN');
  await page
    .getByRole('region', { name: 'gate3 lane' })
    .getByRole('button', { name: 'Scan' })
    .click();
  await expect
    .poll(() => snapshots.at(-1)?.gates.find((g: Gate) => g.id === 'gate3')?.scanner)
    .toBe(false);
  await expect
    .poll(() => snapshots.at(-1)?.gates.find((g: Gate) => g.id === 'gate3')?.outputs)
    .toBe(false);
  await page
    .getByRole('region', { name: 'gate4 lane' })
    .getByLabel('Barcode')
    .fill('GP-000000000005');
  await page
    .getByRole('region', { name: 'gate4 lane' })
    .getByRole('button', { name: 'Scan' })
    .click();
  await expect
    .poll(() =>
      snapshots
        .at(-1)
        ?.events.some((e: Event) => e.gate === 'gate4' && e.line === 'SCAN GP-000000000005'),
    )
    .toBe(true);
  await screenshotPair(page, 'gate3-stopped');
  console.log(
    'gate3-stopped: four accepted; repeat rejected; Gate 3 down after UNKNOWN; Gate 4 still scanned',
  );
});
