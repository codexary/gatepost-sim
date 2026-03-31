#!/usr/bin/env python3
"""Expose the historical loopback-only hub to the standalone venue network."""
import socket
import socketserver

class Forward(socketserver.BaseRequestHandler):
    def handle(self):
        try:
            with socket.create_connection(('127.0.0.1', 7000), timeout=1) as hub:
                hub.settimeout(1)
                data = b''
                while not data.endswith(b'\n') and len(data) <= 256:
                    part = self.request.recv(1)
                    if not part:
                        return
                    data += part
                print(f'hub proxy request: {data.decode(errors="replace").strip()}', flush=True)
                hub.sendall(data)
                response = b''
                while not response.endswith(b'\n') and len(response) <= 256:
                    part = hub.recv(1)
                    if not part:
                        return
                    response += part
                self.request.sendall(response)
        except OSError as error:
            print(f'hub proxy: {error}', flush=True)

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

with Server(('0.0.0.0', 7001), Forward) as server:
    server.serve_forever()
