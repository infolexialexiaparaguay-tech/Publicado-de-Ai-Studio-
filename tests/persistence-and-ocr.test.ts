import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  buildValidTestPdfBuffer,
  registerTenantClient,
  startTestAppServer,
} from './test-helpers';

describe('Persistencia Privada, Extracción PDF Real (pdf-parse v2) y Calendario CPC', () => {
  let srv: Awaited<ReturnType<typeof startTestAppServer>>;
  let tmpStorageDir: string;

  before(async () => {
    tmpStorageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lexia-storage-test-'));
    process.env.PRIVATE_STORAGE_DIR = tmpStorageDir;
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:59999';
    srv = await startTestAppServer();
  });

  after(async () => {
    await srv.close();
    fs.rmSync(tmpStorageDir, { recursive: true, force: true });
  });

  it('extrae texto nativo real de un PDF válido, guarda archivo privado y verifica SHA-256 + aislamiento de descarga', async () => {
    const tenantA = await registerTenantClient(srv.baseUrl, {
      email: 'doc.a@estudio.py',
      fullName: 'Dra. Marta Acosta',
      organizationName: 'Estudio Acosta',
    });
    const tenantB = await registerTenantClient(srv.baseUrl, {
      email: 'doc.b@estudio.py',
      fullName: 'Dr. Luis Vera',
      organizationName: 'Estudio Vera',
    });

    const pdfText =
      'Demanda Laboral Preaviso Paraguay Articulo 87 Codigo del Trabajo Ley 213 93 Salario Gs 3500000 Fecha 15/03/2026 Exp 412/2026';
    const pdfBuf = buildValidTestPdfBuffer(pdfText);
    const expectedSha = crypto.createHash('sha256').update(pdfBuf).digest('hex');

    const extractRes = await tenantA.request('/api/documents/ocr-extract', {
      method: 'POST',
      body: {
        fileName: 'demanda_laboral_prueba.pdf',
        mimeType: 'application/pdf',
        base64Data: pdfBuf.toString('base64'),
        expedienteRef: 'Exp. 412/2026',
        autoIndex: true,
      },
    });

    assert.equal(extractRes.status, 200);
    assert.equal(extractRes.json.ocrMethod, 'pdf_native');
    assert.equal(extractRes.json.sha256, expectedSha);
    assert.match(extractRes.json.extractedText, /Demanda Laboral Preaviso Paraguay/i);
    assert.ok(extractRes.json.jobId);
    assert.ok(extractRes.json.indexedDoc?.docId);

    const docId = extractRes.json.indexedDoc.docId;

    // Verificar descarga binaria exacta con el tenant propietario
    const dlA = await tenantA.request(`/api/documents/indexed/${docId}/download`);
    assert.equal(dlA.status, 200);
    assert.equal(Buffer.compare(dlA.buffer, pdfBuf), 0);

    // Verificar que Tenant B recibe 404 al intentar descargar o eliminar el documento de Tenant A
    const dlB = await tenantB.request(`/api/documents/indexed/${docId}/download`);
    assert.equal(dlB.status, 404);

    const listB = await tenantB.request('/api/documents/indexed');
    assert.equal(listB.status, 200);
    assert.equal(listB.json.documents.length, 0);

    // Verificar job de ingesta registrado
    const jobRes = await tenantA.request(`/api/documents/jobs/${extractRes.json.jobId}`);
    assert.equal(jobRes.status, 200);
    assert.equal(jobRes.json.job.status, 'completado');
  });

  it('rechaza PDFs corruptos con HTTP 422 y bloquea path traversal en disco privado', async () => {
    const tenant = await registerTenantClient(srv.baseUrl, {
      email: 'corrupt.test@estudio.py',
      fullName: 'Dr. Rubén Ortiz',
      organizationName: 'Ortiz Abogados',
    });

    const corruptPdf = Buffer.from('%PDF-1.4\n%%CORRUPT_BINARY_WITHOUT_XREF_OR_PAGES', 'utf8');
    const res = await tenant.request('/api/documents/ocr-extract', {
      method: 'POST',
      body: {
        fileName: 'archivo_danado.pdf',
        mimeType: 'application/pdf',
        base64Data: corruptPdf.toString('base64'),
        autoIndex: false,
      },
    });
    assert.equal(res.status, 422);
    assert.ok(['CORRUPT_PDF', 'SCANNED_PDF_OCR_DEPS_MISSING'].includes(res.json.code));

    const { readPrivateBufferFromDisk } = await import('../server/ocrService');
    assert.throws(() => readPrivateBufferFromDisk(tenant.tenantId, '../otro-tenant/secret.pdf'), /PATH_TRAVERSAL_BLOCKED|Acceso denegado/);
  });

  it('mantiene actualizado el listado determinístico de feriados judiciales Paraguay 2026', async () => {
    const { FERIADOS_SET, FERIADOS_PARAGUAY_2026 } = await import('../src/components/CalculadoraPlazos2026');
    assert.ok(FERIADOS_PARAGUAY_2026.length >= 12);
    assert.equal(FERIADOS_SET.has('2026-05-14'), true);
    assert.equal(FERIADOS_SET.has('2026-05-15'), true);
    assert.equal(FERIADOS_SET.has('2026-12-08'), true);
  });
});
