type Gate = { id: string; scanner: boolean; outputs: boolean; netLed: string };
type Event = { seq: number; gate: string; line: string };
type Snapshot = { gates: Gate[]; events: Event[] };
import { screenshotPair } from './screenshot-pair';
import { test, expect } from '@playwright/test';
const mode = process.env.ADMISSION_SCENARIO || 'before-fix';
test(`hub ${mode} simultaneous admission`, async ({ page }) => {
  let latest: Snapshot;
  page.on('websocket', (socket) =>
    socket.on('framereceived', (frame) => {
      try {
        const msg = JSON.parse(String(frame.payload));
        if (msg.type === 'snapshot') latest = msg;
      } catch {}
    }),
  );
  await page.goto('/');
  await expect.poll(() => latest?.gates.filter((g: Gate) => g.scanner && g.outputs).length).toBe(4);
  const input = page.getByLabel('Barcode', { exact: true }).last();
  let both = 0,
    tries = 0;
  const limit = mode === 'before-fix' ? 200 : 30;
  for (let i = 0; i < limit; i++) {
    const ticket = `GP-${String(100 + i).padStart(12, '0')}`;
    const before = latest.events.at(-1)?.seq || 0;
    await input.fill(ticket);
    await page.getByRole('button', { name: 'Two gates at once' }).click();
    await expect
      .poll(
        () =>
          latest?.events.filter(
            (e: Event) =>
              e.seq > before &&
              ['LIGHT GREEN', 'LIGHT RED'].includes(e.line) &&
              ['gate1', 'gate2'].includes(e.gate),
          ).length,
        { timeout: 5000 },
      )
      .toBe(2);
    const decisions = latest.events.filter(
      (e: Event) =>
        e.seq > before &&
        ['LIGHT GREEN', 'LIGHT RED'].includes(e.line) &&
        ['gate1', 'gate2'].includes(e.gate),
    );
    await expect
      .poll(
        () =>
          latest?.gates.filter((g: Gate) => ['gate1', 'gate2'].includes(g.id) && g.netLed === 'ON')
            .length,
      )
      .toBe(2);
    const greens = decisions.filter((e: Event) => e.line === 'LIGHT GREEN').length;
    tries++;
    console.log(`try ${tries}: ${ticket} greens=${greens}`);
    if (mode === 'before-fix' && greens === 2) {
      both++;
      await screenshotPair(page, 'double-admission-before-fix');
      break;
    }
    if (mode === 'fixed') expect(greens).toBe(1);
  }
  if (mode === 'before-fix') expect(both).toBe(1);
  if (mode === 'fixed') await screenshotPair(page, 'double-admission-fixed');
  console.log(`double admission ${mode}: tries=${tries}, double-green=${both}`);
});
