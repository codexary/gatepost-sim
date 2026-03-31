import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Lane } from '../src/main';
it('scans with Enter and shows device state', () => {
  const send = vi.fn();
  render(
    <Lane
      gate={{
        id: 'gate1',
        scanner: true,
        outputs: true,
        powered: true,
        network: true,
        light: 'GREEN',
        netLed: 'OFF',
        relayUntil: 0,
      }}
      send={send}
    />,
  );
  expect(screen.getByLabelText('Green light on')).toBeTruthy();
  expect(screen.getByText('Network cable plugged')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Barcode'), { target: { value: 'GP-000000000000' } });
  fireEvent.submit(screen.getByLabelText('Barcode').closest('form')!);
  expect(send).toHaveBeenCalledWith({ type: 'scan', gate: 'gate1', barcode: 'GP-000000000000' });
});
