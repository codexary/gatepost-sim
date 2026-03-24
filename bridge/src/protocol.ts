export type Role = 'scanner' | 'outputs';
export type Output =
  | { kind: 'light'; value: 'GREEN' | 'RED' | 'OFF' }
  | { kind: 'relay'; ms: number }
  | { kind: 'net'; value: 'ON' | 'OFF' };
export function hello(line: string): { gate: string; role: Role } | null {
  const match = /^HELLO ([!-~]{1,63}) (scanner|outputs) 1$/.exec(line);
  return match && !/\s/.test(match[1]) ? { gate: match[1], role: match[2] as Role } : null;
}
export function output(line: string): Output | null {
  if (line === 'LIGHT GREEN' || line === 'LIGHT RED' || line === 'LIGHT OFF')
    return { kind: 'light', value: line.slice(6) as 'GREEN' | 'RED' | 'OFF' };
  if (line === 'LED NET ON' || line === 'LED NET OFF')
    return { kind: 'net', value: line.slice(8) as 'ON' | 'OFF' };
  const relay = /^RELAY OPEN (0|[1-9][0-9]*)$/.exec(line);
  if (relay && Number.isSafeInteger(Number(relay[1])) && Number(relay[1]) > 0)
    return { kind: 'relay', ms: Number(relay[1]) };
  return null;
}
export class Lines {
  private pending = '';
  private dropping = false;
  feed(chunk: Buffer, onLine: (line: string) => void, onInvalid: (reason: string) => void) {
    for (const byte of chunk) {
      if (byte === 10) {
        if (this.dropping) onInvalid('overlong line');
        else if (/^[\x20-\x7e]*$/.test(this.pending)) onLine(this.pending);
        else onInvalid('non-ASCII or malformed line');
        this.pending = '';
        this.dropping = false;
      } else if (!this.dropping) {
        if (byte < 32 || byte > 126) {
          this.dropping = true;
          continue;
        }
        if (this.pending.length >= 255) {
          this.dropping = true;
          continue;
        }
        this.pending += String.fromCharCode(byte);
      }
    }
  }
}
export function scanLine(barcode: string) {
  if (!/^[!-~]{1,63}$/.test(barcode) || /\s/.test(barcode)) throw new Error('Invalid barcode');
  return `SCAN ${barcode}\n`;
}
