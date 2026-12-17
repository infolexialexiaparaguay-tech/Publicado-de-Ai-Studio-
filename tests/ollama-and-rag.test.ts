import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { registerTenantClient, startTestAppServer } from './test-helpers';

describe('Integración Ollama Local, Streaming SSE, RAG Híbrido y Degradación 503', () => {
  let srv: Awaited<ReturnType<typeof startTestAppServer>>;
  let mockOllamaServer: http.Server;
  let mockOllamaUrl: string;

  before(async () => {
    mockOllamaServer = http.createServer(async (req, res) => {
      const url = req.url || '';
      if (req.method === 'GET' && url === '/api/tags') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            models: [
              { name: 'qwen2.5:7b-instruct' },
              { name: 'qwen2.5:14b-instruct' },
              { name: 'nomic-embed-text' },
            ],
          })
        );
        return;
      }

      let rawBody = '';
      for await (const chunk of req) {
        rawBody += chunk.toString('utf8');
      }
      const parsed = rawBody ? JSON.parse(rawBody) : {};

      if (req.method === 'POST' && url === '/api/embeddings') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ embedding: [0.42, 0.71, 0.15, 0.9] }));
        return;
      }

      if (req.method === 'POST' && url === '/api/chat') {
        if (parsed.stream) {
          res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
          res.write(
            JSON.stringify({
              message: {
                content: 'Conforme al Art. 87 del Código del Trabajo (Ley 213/93), ',
              },
              done: false,
            }) + '\n'
          );
          res.write(
            JSON.stringify({
              message: {
                content:
                  'corresponden 45 días de preaviso para 3 años de antigüedad. Fuente oficial: https://www.bacn.gov.py/leyes-paraguayas.',
              },
              done: true,
            }) + '\n'
          );
          res.end();
          return;
        }

        // JSON response cuando se solicita schema o json
        const contentText = parsed.format
          ? JSON.stringify({
              answer:
                'Según el documento del estudio [contrato_alquiler.txt | Frag. 1 | Pág. ~1], el canon pactado es de Gs. 4.500.000 mensuales.',
              citations: [
                {
                  source: 'contrato_alquiler.txt · Frag. 1',
                  excerpt: 'canon mensual de Gs. 4.500.000',
                },
              ],
              missingInformation: [],
              confidenceLevel: 'alta',
            })
          : 'Conforme al Art. 87 de la Ley 213/93 (Código del Trabajo), corresponden 45 días de preaviso. Verificar texto consolidado en https://www.bacn.gov.py/leyes-paraguayas.';

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: { content: contentText } }));
        return;
      }

      res.writeHead(404).end();
    });

    await new Promise<void>((resolve) => {
      mockOllamaServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = mockOllamaServer.address() as AddressInfo;
    mockOllamaUrl = `http://127.0.0.1:${addr.port}`;

    process.env.AI_PROVIDER = 'ollama';
    process.env.AI_DISABLE_EXTERNAL = 'true';
    process.env.OLLAMA_BASE_URL = mockOllamaUrl;
    process.env.OLLAMA_MODEL = 'qwen2.5:7b-instruct';
    process.env.OLLAMA_EMBED_MODEL = 'nomic-embed-text';

    srv = await startTestAppServer();
  });

  after(async () => {
    await srv.close();
    await new Promise<void>((resolve) => mockOllamaServer.close(() => resolve()));
  });

  it('ejecuta POST /api/chat y streaming SSE /api/chat/stream contra Ollama sin depender de Gemini', async () => {
    const client = await registerTenantClient(srv.baseUrl, {
      email: 'ollama.chat@estudio.py',
      fullName: 'Dra. Sofía Paredes',
      organizationName: 'Paredes Jurídica',
    });

    const chatRes = await client.request('/api/chat', {
      method: 'POST',
      body: {
        materia: 'Laboral',
        mode: 'Fast',
        messages: [
          {
            role: 'user',
            text: '¿Cuántos días de preaviso corresponden por 3 años de antigüedad?',
          },
        ],
      },
    });
    assert.equal(chatRes.status, 200);
    assert.equal(chatRes.json.providerUsed, 'ollama');
    assert.match(chatRes.json.text, /Art\. 87/);
    assert.ok(chatRes.json.verificationReport);

    // Streaming SSE
    const sseRes = await client.request('/api/chat/stream', {
      method: 'POST',
      body: {
        materia: 'Laboral',
        mode: 'Pro',
        messages: [
          { role: 'user', text: 'Preaviso por 3 años según Art. 87 Ley 213/93' },
        ],
      },
    });
    assert.equal(sseRes.status, 200);
    assert.match(sseRes.text, /event: status/);
    assert.match(sseRes.text, /event: chunk/);
    assert.match(sseRes.text, /event: done/);
  });

  it('importa fuente oficial paraguaya, indexa documento privado y ejecuta RAG híbrido + Q&A aislado', async () => {
    const client = await registerTenantClient(srv.baseUrl, {
      email: 'rag.owner@estudio.py',
      fullName: 'Dr. Nicolás Duarte',
      organizationName: 'Duarte & Cía',
    });

    // Importar norma oficial desde dominio oficial autorizado (.gov.py)
    const imp = await client.request('/api/normative/import', {
      method: 'POST',
      body: {
        sourceName: 'BACN – Leyes Paraguayas',
        url: 'https://www.bacn.gov.py/leyes-paraguayas/ejemplo-7021',
        docType: 'Ley Nacional',
        ley: 'Ley 7021/2022',
        numero: 'Art. 45',
        titulo: 'Principio de Transparencia en Contrataciones',
        estado: 'Vigente',
        contenido:
          'Los procedimientos de suministro y contrataciones públicas deberán publicarse íntegramente en el portal de la DNCP.',
      },
    });
    assert.equal(imp.status, 201);
    assert.ok(imp.json.source.sha256);

    // Rechazar dominio no oficial
    const badImp = await client.request('/api/normative/import', {
      method: 'POST',
      body: {
        sourceName: 'Blog no oficial',
        url: 'https://ejemplo-no-oficial.com/ley',
        docType: 'Ley',
        ley: 'Ley 1/99',
        numero: 'Art. 1',
        titulo: 'Prueba',
        estado: 'Vigente',
        contenido: 'Texto largo de prueba no oficial suficientemente extenso.',
      },
    });
    assert.equal(badImp.status, 400);

    // Indexar texto privado y ejecutar Q&A RAG privado
    const ocr = await client.request('/api/documents/ocr-extract', {
      method: 'POST',
      body: {
        fileName: 'contrato_alquiler.txt',
        rawText:
          'CONTRATO DE LOCACIÓN EN ASUNCIÓN. Canon mensual pactado en Gs. 4.500.000 pagadero del 1 al 5 de cada mes.',
        expedienteRef: 'Exp. 88/2026',
        autoIndex: true,
      },
    });
    assert.equal(ocr.status, 200);

    const qa = await client.request('/api/documents/qa', {
      method: 'POST',
      body: {
        question: '¿Cuál es el canon mensual pactado?',
        docId: ocr.json.indexedDoc.docId,
      },
    });
    assert.equal(qa.status, 200);
    assert.equal(qa.json.retrievedChunksCount, 1);
    assert.equal(qa.json.retrievalMode, 'hybrid-vector+lexical');
    assert.match(qa.json.answer, /4\.500\.000/);
  });

  it('responde HTTP 503 controlado AI_PROVIDER_UNAVAILABLE cuando Ollama está caído', async () => {
    const client = await registerTenantClient(srv.baseUrl, {
      email: 'offline.ai@estudio.py',
      fullName: 'Dra. Elena Rojas',
      organizationName: 'Rojas Legal',
    });

    const prevUrl = process.env.OLLAMA_BASE_URL;
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:59998';
    try {
      const res = await client.request('/api/chat', {
        method: 'POST',
        body: {
          materia: 'Civil',
          mode: 'Fast',
          messages: [{ role: 'user', text: 'Consulta con Ollama apagado' }],
        },
      });
      assert.equal(res.status, 503);
      assert.equal(res.json.code, 'AI_PROVIDER_UNAVAILABLE');
    } finally {
      process.env.OLLAMA_BASE_URL = prevUrl;
    }
  });
});
