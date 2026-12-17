import dotenv from 'dotenv';
import { OllamaProvider, getAllProvidersHealth } from '../server/aiProvider';

dotenv.config();

async function main() {
  console.log('=== Benchmark IA Local — LexIAParaguay ===');
  const health = await getAllProvidersHealth();
  console.log('Proveedor activo:', health.activeProvider);
  console.log('Estado Ollama:', JSON.stringify(health.ollama, null, 2));

  if (health.ollama.status !== 'ok') {
    console.warn('\nNo se pudo completar la prueba de inferencia porque Ollama no está listo.');
    console.warn('Detalle:', health.ollama.detail);
    console.warn('Pasos sugeridos:');
    console.warn('  1. Inicia el servicio Ollama (ollama serve).');
    console.warn(`  2. Descarga el modelo configurado: ollama pull ${health.ollama.configuredModel}`);
    console.warn(`  3. Descarga embeddings locales: ollama pull ${health.ollama.embedModel || 'nomic-embed-text'}`);
    process.exit(2);
  }

  const ollama = new OllamaProvider();
  const prompt =
    'Indica brevemente cuántos días de preaviso corresponden en Paraguay por 3 años de antigüedad según Art. 87 del Código del Trabajo.';

  const t0 = Date.now();
  const res = await ollama.generateText({
    mode: 'Fast',
    systemInstruction:
      'Responde en castellano jurídico conciso citando únicamente normas paraguayas vigentes.',
    prompt,
    endpoint: 'benchmark:ai',
  });
  const totalMs = Date.now() - t0;

  const tEmb = Date.now();
  const vec = await ollama.embed(prompt);
  const embMs = Date.now() - tEmb;

  console.log('\n--- Resultado de Benchmark ---');
  console.log(`Modelo chat: ${res.modelUsed}`);
  console.log(`Latencia chat: ${totalMs} ms`);
  console.log(`Longitud respuesta: ${res.text.length} caracteres`);
  console.log(`Vista previa: ${res.text.slice(0, 220)}...`);
  console.log(
    vec
      ? `Embeddings (${health.ollama.embedModel}): OK (${vec.length} dimensiones en ${embMs} ms)`
      : `Embeddings (${health.ollama.embedModel}): No disponible (puedes instalarlo con ollama pull ${health.ollama.embedModel})`
  );
}

main().catch((err) => {
  console.error('Error en benchmark-ai:', err instanceof Error ? err.message : err);
  process.exit(1);
});
