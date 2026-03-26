import { describe, it, expect } from 'vitest';
import { hello, output, Lines, scanLine } from '../src/protocol.js';
describe('wire protocol', () => {
  it('recognizes both HELLO roles and rejects malformed lines', () => {
    expect(hello('HELLO gate1 scanner 1')).toEqual({ gate: 'gate1', role: 'scanner' });
    expect(hello('HELLO gate1 outputs 1')).toEqual({ gate: 'gate1', role: 'outputs' });
    expect(hello('HELLO gate1 scanner 2')).toBeNull();
    expect(hello('HELLO bad gate scanner 1')).toBeNull();
  });
  it('parses output commands and rejects unknown lines', () => {
    expect(output('LIGHT GREEN')).toEqual({ kind: 'light', value: 'GREEN' });
    expect(output('RELAY OPEN 2000')).toEqual({ kind: 'relay', ms: 2000 });
    expect(output('LED NET OFF')).toEqual({ kind: 'net', value: 'OFF' });
    expect(output('RELAY OPEN -2')).toBeNull();
    expect(output('BOGUS')).toBeNull();
  });
  it('discards overlong and non-ASCII lines through LF', () => {
    const lines: string[] = [],
      bad: string[] = [];
    const parser = new Lines();
    parser.feed(
      Buffer.from('A'.repeat(256)),
      (l) => lines.push(l),
      (r) => bad.push(r),
    );
    parser.feed(
      Buffer.from('\nLIGHT GREEN\n'),
      (l) => lines.push(l),
      (r) => bad.push(r),
    );
    parser.feed(
      Buffer.from([0xff, 10]),
      (l) => lines.push(l),
      (r) => bad.push(r),
    );
    expect(lines).toEqual(['LIGHT GREEN']);
    expect(bad).toHaveLength(2);
  });
  it('bounds outgoing scans', () => {
    expect(scanLine('GP-1')).toBe('SCAN GP-1\n');
    expect(() => scanLine('a'.repeat(64))).toThrow();
  });
});
