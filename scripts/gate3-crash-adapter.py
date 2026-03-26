#!/usr/bin/env python3
"""Connect a pre-device-layer gate binary to the simulator for the historical crash demo."""
import socket
import subprocess
import sys
import threading

binary, tickets = sys.argv[1:]
scanner = socket.create_connection(('bridge', 7600))
outputs = socket.create_connection(('bridge', 7600))
scanner.sendall(b'HELLO gate3 scanner 1\n')
outputs.sendall(b'HELLO gate3 outputs 1\nLED NET OFF\n')
child = subprocess.Popen([binary, tickets], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

def dark():
    try:
        outputs.sendall(b'LIGHT OFF\n')
    except OSError:
        pass

with scanner.makefile('rb') as stream:
    for line in stream:
        if not line.startswith(b'SCAN '):
            continue
        child.stdin.write(line[5:])
        child.stdin.flush()
        decision = child.stdout.readline()
        if not decision:
            break
        if decision == b'ACCEPT\n':
            outputs.sendall(b'LIGHT GREEN\nRELAY OPEN 2000\n')
            threading.Timer(2, dark).start()
        elif decision == b'REJECT\n':
            outputs.sendall(b'LIGHT RED\n')
            threading.Timer(1, dark).start()
child.wait()
print(f"Gate 3 crash scenario gated returncode={child.returncode}", file=sys.stderr, flush=True)
scanner.close()
outputs.close()
sys.exit(child.returncode)
