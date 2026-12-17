import crypto from 'crypto';
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { PDFParse } from 'pdf-parse';
import { createWorker } from 'tesseract.js';

const execFileAsync = promisify(execFile);

export type OcrMethod = 'pdf_native' | 'tesseract_ocr' | 'plain_text';

export interface ExtractedPageDetail {
  pageNumber: number;
  extractionMethod: OcrMethod;
  confidence: number | null;
  textContent: string;
}

export interface LocalDocumentExtractionOutput {
  extractedText: string;
  pages: ExtractedPageDetail[];
  ocrMethod: OcrMethod;
  ocrConfidence: number | null;
  readableQuality: 'alta' | 'media' | 'parcial';
  notes: string;
  sha256: string;
  byteSize: number;
  detectedMimeType: string;
}

export class DocumentUploadError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code: string, statusCode = 400) {
    super(message);
    this.name = 'DocumentUploadError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getPrivateStorageRoot(): string {
  const raw = process.env.PRIVATE_STORAGE_DIR?.trim() || './storage/private_docs';
  return path.resolve(process.cwd(), raw);
}

export function getMaxUploadBytes(): number {
  const n = Number(process.env.MAX_UPLOAD_BYTES);
  return Number.isFinite(n) && n >= 1024 ? n : 10 * 1024 * 1024;
}

export function ensurePrivateStorageDirectory(tenantId: string): string {
  const root = getPrivateStorageRoot();
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const tenantDir = path.resolve(root, safeTenant);
  if (tenantDir !== root && !tenantDir.startsWith(root + path.sep)) {
    throw new DocumentUploadError('Ruta de almacenamiento inválida.', 'INVALID_STORAGE_PATH', 400);
  }
  fs.mkdirSync(tenantDir, { recursive: true });
  return tenantDir;
}

export function detectMagicMimeType(buffer: Buffer, declaredMime?: string): string {
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF') {
    return 'application/pdf';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  // Verificar si es texto UTF-8 válido (sin bytes nulos binarios)
  const sample = buffer.subarray(0, Math.min(4096, buffer.length));
  if (!sample.includes(0) && (declaredMime?.startsWith('text/') || declaredMime === 'application/json' || !declaredMime)) {
    return declaredMime === 'application/json' ? 'application/json' : 'text/plain';
  }

  throw new DocumentUploadError(
    'Formato de archivo no permitido o cabecera binaria inválida. Solo se aceptan PDF, PNG, JPEG, WEBP y texto plano UTF-8.',
    'UNSUPPORTED_MIME',
    400
  );
}

export function savePrivateBufferToDisk(params: {
  tenantId: string;
  buffer: Buffer;
  extension: string;
}): { storageKey: string; absolutePath: string; sha256: string } {
  const maxBytes = getMaxUploadBytes();
  if (params.buffer.byteLength === 0) {
    throw new DocumentUploadError('El archivo está vacío.', 'EMPTY_FILE', 400);
  }
  if (params.buffer.byteLength > maxBytes) {
    throw new DocumentUploadError(
      `El archivo excede el límite máximo permitido de ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      'FILE_TOO_LARGE',
      413
    );
  }

  const root = getPrivateStorageRoot();
  const tenantDir = ensurePrivateStorageDirectory(params.tenantId);
  const safeExt = params.extension.replace(/[^a-z0-9.]/gi, '').slice(0, 10) || '.bin';
  const fileName = `${crypto.randomUUID()}${safeExt.startsWith('.') ? safeExt : `.${safeExt}`}`;
  const absolutePath = path.resolve(tenantDir, fileName);

  if (!absolutePath.startsWith(root + path.sep)) {
    throw new DocumentUploadError('Ruta fuera del almacenamiento privado.', 'PATH_TRAVERSAL_BLOCKED', 403);
  }

  fs.writeFileSync(absolutePath, params.buffer);
  const storageKey = path.relative(root, absolutePath);
  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');

  return { storageKey, absolutePath, sha256 };
}

export function readPrivateBufferFromDisk(tenantId: string, storageKey: string): Buffer | null {
  const root = getPrivateStorageRoot();
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const expectedTenantPrefix = path.resolve(root, safeTenant) + path.sep;
  const resolved = path.resolve(root, storageKey);
  if (!resolved.startsWith(expectedTenantPrefix)) {
    throw new DocumentUploadError('Acceso denegado fuera del tenant.', 'PATH_TRAVERSAL_BLOCKED', 403);
  }
  if (!fs.existsSync(resolved)) return null;
  return fs.readFileSync(resolved);
}

export function deletePrivateFileFromDisk(tenantId: string, storageKey?: string | null): void {
  if (!storageKey) return;
  try {
    const root = getPrivateStorageRoot();
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const expectedTenantPrefix = path.resolve(root, safeTenant) + path.sep;
    const resolved = path.resolve(root, storageKey);
    if (resolved.startsWith(expectedTenantPrefix) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Limpieza best-effort en disco
  }
}

async function hasSystemBinary(binName: string): Promise<boolean> {
  try {
    await execFileAsync('which', [binName], { timeout: 1500 });
    return true;
  } catch {
    return false;
  }
}

export async function getOcrCapabilitiesHealth() {
  const [hasTesseractCli, hasPdftoppm] = await Promise.all([
    hasSystemBinary('tesseract'),
    hasSystemBinary('pdftoppm'),
  ]);
  const tessdataPrefix = process.env.TESSDATA_PREFIX?.trim() || null;
  const hasLocalTrainedData = Boolean(
    tessdataPrefix && fs.existsSync(path.join(tessdataPrefix, 'spa.traineddata'))
  );

  return {
    pdfNativeParser: 'pdf-parse v2 (disponible offline)',
    tesseractCliInstalled: hasTesseractCli,
    pdftoppmInstalled: hasPdftoppm,
    tesseractJsBundled: true,
    tessdataPrefix,
    offlineSpaTrainedDataPresent: hasLocalTrainedData || hasTesseractCli,
    ocrLangs: (process.env.OCR_LANGS || 'spa').trim(),
    storageDir: getPrivateStorageRoot(),
  };
}

async function runTesseractOnImageBuffer(imageBuffer: Buffer): Promise<{ text: string; confidence: number }> {
  const langs = (process.env.OCR_LANGS || 'spa').trim();
  const hasCli = await hasSystemBinary('tesseract');

  if (hasCli) {
    const tmpFile = path.join(os.tmpdir(), `lexia-ocr-${crypto.randomUUID()}.img`);
    fs.writeFileSync(tmpFile, imageBuffer);
    try {
      const { stdout } = await execFileAsync('tesseract', [tmpFile, 'stdout', '-l', langs], {
        timeout: 30_000,
        maxBuffer: 10 * 1024 * 1024,
      });
      return { text: stdout.trim(), confidence: 0.85 };
    } finally {
      fs.unlink(tmpFile, () => {});
    }
  }

  // Fallback a tesseract.js local (usa TESSDATA_PREFIX si está definido para entornos offline)
  const tessdataPrefix = process.env.TESSDATA_PREFIX?.trim();
  const workerOpts: Record<string, unknown> = {};
  if (tessdataPrefix && fs.existsSync(tessdataPrefix)) {
    workerOpts.langPath = tessdataPrefix;
    workerOpts.gzip = false;
  }

  const worker = await createWorker(langs, 1, workerOpts);
  try {
    const ret = await worker.recognize(imageBuffer);
    return {
      text: (ret.data.text || '').trim(),
      confidence: typeof ret.data.confidence === 'number' ? Math.round(ret.data.confidence) / 100 : 0.75,
    };
  } finally {
    await worker.terminate();
  }
}

async function tryRasterizeAndOcrScannedPdf(pdfBuffer: Buffer): Promise<ExtractedPageDetail[] | null> {
  const [hasPdftoppm, hasTesseract] = await Promise.all([
    hasSystemBinary('pdftoppm'),
    hasSystemBinary('tesseract'),
  ]);
  if (!hasPdftoppm && !(process.env.TESSDATA_PREFIX?.trim())) {
    return null;
  }
  if (!hasPdftoppm) return null;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lexia-pdfocr-'));
  const pdfPath = path.join(tmpDir, 'input.pdf');
  const outPrefix = path.join(tmpDir, 'page');
  fs.writeFileSync(pdfPath, pdfBuffer);

  try {
    await execFileAsync('pdftoppm', ['-png', '-r', '180', '-f', '1', '-l', '12', pdfPath, outPrefix], {
      timeout: 45_000,
    });
    const pngFiles = fs
      .readdirSync(tmpDir)
      .filter((f) => f.endsWith('.png'))
      .sort();
    if (pngFiles.length === 0) return null;

    const pages: ExtractedPageDetail[] = [];
    for (let i = 0; i < pngFiles.length; i++) {
      const imgBuf = fs.readFileSync(path.join(tmpDir, pngFiles[i]));
      if (hasTesseract || process.env.TESSDATA_PREFIX?.trim()) {
        const ocr = await runTesseractOnImageBuffer(imgBuf);
        pages.push({
          pageNumber: i + 1,
          extractionMethod: 'tesseract_ocr',
          confidence: ocr.confidence,
          textContent: ocr.text || '[ILEGIBLE]',
        });
      }
    }
    return pages.length > 0 ? pages : null;
  } catch {
    return null;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export async function extractDocumentTextLocally(params: {
  buffer: Buffer;
  fileName: string;
  declaredMime?: string;
}): Promise<LocalDocumentExtractionOutput> {
  const detectedMimeType = detectMagicMimeType(params.buffer, params.declaredMime);
  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');
  const byteSize = params.buffer.byteLength;

  if (detectedMimeType === 'text/plain' || detectedMimeType === 'application/json') {
    const textContent = params.buffer.toString('utf8').replace(/\r\n/g, '\n').trim();
    if (!textContent) {
      throw new DocumentUploadError('El documento de texto no contiene caracteres legibles.', 'EMPTY_TEXT', 400);
    }
    return {
      extractedText: `[Página 1]\n${textContent}`,
      pages: [
        {
          pageNumber: 1,
          extractionMethod: 'plain_text',
          confidence: 1,
          textContent,
        },
      ],
      ocrMethod: 'plain_text',
      ocrConfidence: 1,
      readableQuality: 'alta',
      notes: 'Texto plano UTF-8 extraído directamente en servidor.',
      sha256,
      byteSize,
      detectedMimeType,
    };
  }

  if (detectedMimeType === 'application/pdf') {
    let parser: PDFParse | null = null;
    try {
      parser = new PDFParse({ data: new Uint8Array(params.buffer) });
      const textRes = await parser.getText();
      const nativePages: ExtractedPageDetail[] = (textRes.pages || []).map((p) => ({
        pageNumber: p.num,
        extractionMethod: 'pdf_native',
        confidence: 0.98,
        textContent: (p.text || '').trim(),
      }));

      const totalChars = nativePages.reduce((acc, p) => acc + p.textContent.length, 0);
      const pageCount = Math.max(1, nativePages.length || textRes.total || 1);
      const avgCharsPerPage = totalChars / pageCount;

      if (avgCharsPerPage >= 35 && totalChars > 0) {
        const formatted = nativePages
          .filter((p) => p.textContent.length > 0)
          .map((p) => `[Página ${p.pageNumber}]\n${p.textContent}`)
          .join('\n\n');
        return {
          extractedText: formatted || textRes.text.trim(),
          pages: nativePages,
          ocrMethod: 'pdf_native',
          ocrConfidence: 0.98,
          readableQuality: 'alta',
          notes: `Texto digital extraído nativamente de ${pageCount} página(s) PDF mediante pdf-parse.`,
          sha256,
          byteSize,
          detectedMimeType,
        };
      }

      // PDF escaneado o con muy poco texto embebido: intentar OCR local (pdftoppm + tesseract)
      const ocrPages = await tryRasterizeAndOcrScannedPdf(params.buffer);
      if (ocrPages && ocrPages.some((p) => p.textContent && p.textContent !== '[ILEGIBLE]')) {
        const avgConf =
          ocrPages.reduce((s, p) => s + (p.confidence || 0.7), 0) / ocrPages.length;
        const formatted = ocrPages
          .map((p) => `[Página ${p.pageNumber}]\n${p.textContent}`)
          .join('\n\n');
        return {
          extractedText: formatted,
          pages: ocrPages,
          ocrMethod: 'tesseract_ocr',
          ocrConfidence: Math.round(avgConf * 100) / 100,
          readableQuality: avgConf >= 0.75 ? 'media' : 'parcial',
          notes: `OCR local ejecutado con Tesseract sobre ${ocrPages.length} página(s) rasterizadas.`,
          sha256,
          byteSize,
          detectedMimeType,
        };
      }

      throw new DocumentUploadError(
        'El PDF parece escaneado (sin capa de texto digital) y el servidor actual no tiene instalados pdftoppm + tesseract-ocr-spa para rasterizarlo localmente. Instala poppler-utils y tesseract-ocr-spa en el host o sube las páginas como PNG/JPG.',
        'SCANNED_PDF_OCR_DEPS_MISSING',
        422
      );
    } catch (err) {
      if (err instanceof DocumentUploadError) throw err;
      const msg = err instanceof Error ? err.message : String(err || '');
      if (/password|encrypted/i.test(msg)) {
        throw new DocumentUploadError(
          'El archivo PDF está cifrado con contraseña. Desbloquéalo antes de cargarlo.',
          'ENCRYPTED_PDF',
          422
        );
      }
      throw new DocumentUploadError(
        `No se pudo leer el archivo PDF ("${params.fileName}"): archivo dañado o formato no estándar.`,
        'CORRUPT_PDF',
        422
      );
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }
  }

  // Imágenes (PNG / JPEG / WEBP) -> OCR local con Tesseract
  try {
    const ocr = await runTesseractOnImageBuffer(params.buffer);
    if (!ocr.text) {
      return {
        extractedText: '[Página 1]\n[ILEGIBLE]',
        pages: [
          {
            pageNumber: 1,
            extractionMethod: 'tesseract_ocr',
            confidence: ocr.confidence,
            textContent: '[ILEGIBLE]',
          },
        ],
        ocrMethod: 'tesseract_ocr',
        ocrConfidence: ocr.confidence,
        readableQuality: 'parcial',
        notes: 'Imagen procesada con Tesseract sin texto legible detectado.',
        sha256,
        byteSize,
        detectedMimeType,
      };
    }

    return {
      extractedText: `[Página 1]\n${ocr.text}`,
      pages: [
        {
          pageNumber: 1,
          extractionMethod: 'tesseract_ocr',
          confidence: ocr.confidence,
          textContent: ocr.text,
        },
      ],
      ocrMethod: 'tesseract_ocr',
      ocrConfidence: ocr.confidence,
      readableQuality: ocr.confidence >= 0.78 ? 'alta' : 'media',
      notes: 'Imagen procesada localmente con OCR Tesseract.',
      sha256,
      byteSize,
      detectedMimeType,
    };
  } catch (err) {
    throw new DocumentUploadError(
      `Error ejecutando OCR local sobre la imagen (${err instanceof Error ? err.message : 'Tesseract no disponible o sin spa.traineddata offline'}).`,
      'OCR_ENGINE_UNAVAILABLE',
      503
    );
  }
}

export function extractDeterministicLegalEntities(text: string) {
  const dates = Array.from(
    new Set(text.match(/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g) || [])
  ).slice(0, 12);
  const amountsGs = Array.from(
    new Set(text.match(/(?:Gs\.?|PYG|guaran[íi]es)\s*[\d.,]+/gi) || [])
  ).slice(0, 12);
  const expedienteNumbers = Array.from(
    new Set(text.match(/(?:Exp\.?|Causa|N[°º])\s*\d{1,6}(?:\/\d{2,4})?/gi) || [])
  ).slice(0, 10);

  return {
    parties: [] as string[],
    dates,
    expedienteNumbers,
    amountsGs,
    obligations: [] as string[],
  };
}

export function getExtensionForMime(mimeType: string, fallbackName: string): string {
  if (mimeType === 'application/pdf') return '.pdf';
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/jpeg') return '.jpg';
  if (mimeType === 'image/webp') return '.webp';
  const ext = path.extname(fallbackName || '').toLowerCase();
  return ext || '.txt';
}
