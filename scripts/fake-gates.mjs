import net from 'node:net';

for (let i = 1; i <= 4; i++) {
  const gate = `gate${i}`;
  function connect() {
    let pending = '';
    let retrying = false;
    const retry = () => {
      if (retrying) return;
      retrying = true;
      scanner.destroy();
      outputs.destroy();
      setTimeout(connect, 1000);
    };
    const scanner = net.connect(7600, '127.0.0.1', () =>
      scanner.write(`HELLO ${gate} scanner 1\n`),
    );
    const outputs = net.connect(7600, '127.0.0.1', () =>
      outputs.write(`HELLO ${gate} outputs 1\nLED NET ON\n`),
    );
    scanner.on('error', retry);
    outputs.on('error', retry);
    scanner.on('close', retry);
    outputs.on('close', retry);
    scanner.on('data', (chunk) => {
      pending += chunk;
      let index;
      while ((index = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, index);
        pending = pending.slice(index + 1);
        if (!line.startsWith('SCAN ')) continue;
        const accepted = line.slice(5).startsWith('GP-');
        outputs.write(accepted ? 'LIGHT GREEN\nRELAY OPEN 2000\n' : 'LIGHT RED\n');
        setTimeout(
          () => {
            if (!outputs.destroyed) outputs.write('LIGHT OFF\n');
          },
          accepted ? 2000 : 1000,
        );
      }
    });
  }
  connect();
}
