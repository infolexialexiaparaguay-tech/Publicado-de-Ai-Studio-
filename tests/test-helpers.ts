import http from 'http';
import type { AddressInfo } from 'net';

// Activa entorno aislado antes de importar server.ts en las pruebas
process.env.LEXIA_NO_LISTEN = 'true';
process.env.ALLOW_INSECURE_DEV_STORE = 'true';
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret-lexia-paraguay-2026-min-32-chars';

export interface TestClient {
  baseUrl: string;
  cookie: string;
  csrfToken: string;
  tenantId: string;
  userId: string;
  request(
    path: string,
    init?: {
      method?: string;
      headers?: Record<string, string>;
      body?: unknown;
      includeAuthCookie?: boolean;
      includeCsrf?: boolean;
    }
  ): Promise<{ status: number; json: any; text: string; headers: Headers; buffer: Buffer }>;
}

export async function startTestAppServer() {
  const [{ createApp }, { db }] = await Promise.all([
    import('../server'),
    import('../server/db'),
  ]);
  db.resetMemoryStoreForTests();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    db,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

export function createTestClient(baseUrl: string): TestClient {
  const client: TestClient = {
    baseUrl,
    cookie: '',
    csrfToken: '',
    tenantId: '',
    userId: '',
    async request(path, init = {}) {
      const method = (init.method || 'GET').toUpperCase();
      const headers: Record<string, string> = {
        ...(init.headers || {}),
      };
      if (init.body !== undefined && !headers['content-type'] && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      if (init.includeAuthCookie !== false && client.cookie) {
        headers['Cookie'] = client.cookie;
      }
      if (
        init.includeCsrf !== false &&
        client.csrfToken &&
        method !== 'GET' &&
        method !== 'HEAD' &&
        !headers['x-lexia-csrf']
      ) {
        headers['x-lexia-csrf'] = client.csrfToken;
      }

      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body:
          init.body === undefined
            ? undefined
            : typeof init.body === 'string'
              ? init.body
              : JSON.stringify(init.body),
      });

      const setCookie = res.headers.get('set-cookie');
      if (setCookie) {
        const pair = setCookie.split(';')[0];
        if (pair.startsWith('lexia_sid=')) {
          const val = pair.slice('lexia_sid='.length);
          client.cookie = val ? pair : '';
        }
      }

      const arrBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrBuf);
      const text = buffer.toString('utf8');
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }

      return { status: res.status, json, text, headers: res.headers, buffer };
    },
  };
  return client;
}

export async function registerTenantClient(
  baseUrl: string,
  params: {
    email: string;
    password?: string;
    fullName: string;
    organizationName: string;
    matricula?: string;
  }
): Promise<TestClient> {
  const client = createTestClient(baseUrl);
  const res = await client.request('/api/auth/register', {
    method: 'POST',
    body: {
      email: params.email,
      password: params.password || 'ClaveSegura2026!',
      fullName: params.fullName,
      organizationName: params.organizationName,
      matricula: params.matricula || 'CSJ-9999',
    },
  });
  if (res.status !== 201 || !res.json?.csrfToken) {
    throw new Error(`Fallo registro de prueba (${res.status}): ${res.text}`);
  }
  client.csrfToken = res.json.csrfToken;
  client.tenantId = res.json.tenant.id;
  client.userId = res.json.user.id;
  return client;
}

export function buildValidTestPdfBuffer(textContent: string): Buffer {
  const safeText = textContent.replace(/[()\\]/g, ' ');
  const streamBody = `BT /F1 12 Tf 72 720 Td (${safeText}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'latin1')} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  const header = '%PDF-1.4\n';
  let body = header;
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'latin1'));
    body += obj;
  }
  const xrefOffset = Buffer.byteLength(body, 'latin1');
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body + xref + trailer, 'latin1');
}
