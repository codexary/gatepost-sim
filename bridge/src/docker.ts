import http from 'node:http';
const project = process.env.COMPOSE_PROJECT_NAME || 'gatepost-sim-devices';
const services = (process.env.GATE_SERVICES || 'gate1,gate2,gate3,gate4').split(',');
const venueNetwork = process.env.VENUE_NETWORK || `${project}_venue`;
const socketPath = process.env.DOCKER_SOCKET || '/var/run/docker.sock';
export function allowed(labels: Record<string, string>, id: string) {
  return (
    labels['com.docker.compose.project'] === project &&
    services.includes(labels['com.docker.compose.service']) &&
    labels['com.docker.compose.service'] === id
  );
}
export function request(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; data: unknown }> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(
      {
        socketPath,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          let data: unknown = raw;
          try {
            data = JSON.parse(raw);
          } catch {}
          resolve({ status: res.statusCode || 0, data });
        });
      },
    );
    req.on('error', reject);
    req.end(payload);
  });
}
async function checked(method: string, path: string, body?: unknown) {
  const result = await request(method, path, body);
  if (result.status >= 300) {
    const message =
      result.data && typeof result.data === 'object' && 'message' in result.data
        ? String(result.data.message)
        : JSON.stringify(result.data);
    throw new Error(`Docker API ${result.status}: ${message}`);
  }
  return result.data;
}
export async function socketHealth(): Promise<{ ok: boolean; message: string }> {
  try {
    await checked('GET', '/_ping');
    return { ok: true, message: 'Docker socket accessible' };
  } catch (error) {
    return { ok: false, message: String(error) };
  }
}
type Container = {
  Id: string;
  Config: { Labels: Record<string, string> };
  NetworkSettings: {
    Networks: Record<
      string,
      {
        IPAMConfig?: { IPv4Address?: string; IPv6Address?: string } | null;
        IPAddress?: string;
        GlobalIPv6Address?: string;
        MacAddress?: string;
        Aliases?: string[];
      }
    >;
  };
};
export async function action(id: string, kind: 'power' | 'network', on: boolean) {
  if (!services.includes(id)) throw new Error('Service not allowed');
  const list = (await checked(
    'GET',
    `/containers/json?all=1&filters=${encodeURIComponent(JSON.stringify({ label: [`com.docker.compose.project=${project}`, `com.docker.compose.service=${id}`] }))}`,
  )) as { Id: string }[];
  if (list.length !== 1) throw new Error(`Expected one container for ${id}, found ${list.length}`);
  const container = (await checked('GET', `/containers/${list[0].Id}/json`)) as Container;
  if (!allowed(container.Config.Labels || {}, id)) throw new Error('Container labels refused');
  const cid = container.Id;
  if (kind === 'power') await checked('POST', `/containers/${cid}/${on ? 'start' : 'kill'}`);
  else {
    const network = container.NetworkSettings.Networks[venueNetwork];
    if (on) {
      if (network) return;
      const saved = networkSettings.get(cid);
      if (!saved) throw new Error('Original network settings unavailable');
      await checked('POST', `/networks/${encodeURIComponent(venueNetwork)}/connect`, {
        Container: cid,
        EndpointConfig: saved,
      });
    } else {
      if (!network) return;
      networkSettings.set(cid, {
        IPAMConfig: network.IPAMConfig ?? {
          IPv4Address: network.IPAddress,
          IPv6Address: network.GlobalIPv6Address,
        },
        MacAddress: network.MacAddress,
        Aliases: network.Aliases,
      });
      await checked('POST', `/networks/${encodeURIComponent(venueNetwork)}/disconnect`, {
        Container: cid,
        Force: false,
      });
    }
  }
}
const networkSettings = new Map<string, unknown>();
