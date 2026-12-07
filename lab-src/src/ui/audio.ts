/**
 * Audio local con Web Audio (API nativa del navegador, sin dependencias). Nada sale del
 * dispositivo: los archivos se decodifican y la grabación se procesa en memoria.
 */
export const MAX_SECONDS = 30;

function mono(buf: AudioBuffer, maxSeconds = MAX_SECONDS): { x: Float32Array; fs: number; truncated: boolean; channels: number } {
  const n = Math.min(buf.length, Math.round(maxSeconds * buf.sampleRate)), x = new Float32Array(n);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / buf.numberOfChannels; }
  return { x, fs: buf.sampleRate, truncated: n < buf.length, channels: buf.numberOfChannels };
}

/** Decodifica un archivo de audio (wav, mp3, ogg, m4a… lo que soporte el navegador) a mono. */
export async function decodeAudioFile(file: File) {
  const data = await file.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, 44100);
  try { return mono(await ctx.decodeAudioData(data)); }
  catch { throw new Error(`El navegador no pudo decodificar "${file.name}". Prueba con WAV o MP3.`); }
}

/** Graba `seconds` segundos del micrófono. Requiere permiso del usuario. */
export async function recordMicrophone(seconds: number, onTick?: (s: number) => void) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite grabar audio.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  try {
    const rec = new MediaRecorder(stream), chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.start();
    for (let s = 0; s < seconds; s++) { onTick?.(seconds - s); await new Promise((r) => setTimeout(r, 1000)); }
    rec.stop(); await done;
    const blob = new Blob(chunks, { type: rec.mimeType });
    const ctx = new OfflineAudioContext(1, 1, 44100);
    return mono(await ctx.decodeAudioData(await blob.arrayBuffer()), seconds + 1);
  } finally { stream.getTracks().forEach((t) => t.stop()); }
}

let ctx: AudioContext | null = null, current: AudioBufferSourceNode | null = null;
/** Reproduce muestras (normalizadas a pico 0,9 para no saturar). Devuelve la duración. */
export function play(x: ArrayLike<number>, fs: number) {
  stop();
  ctx ??= new AudioContext();
  let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  const g = pk > 0 ? 0.9 / pk : 1;
  // AudioBuffer admite 3 000–768 000 Hz; fuera de ese rango no se puede reproducir tal cual
  if (fs < 3000 || fs > 768000) throw new Error(`No se puede reproducir con fs = ${fs} Hz (el navegador admite 3 000–768 000 Hz).`);
  const b = ctx.createBuffer(1, x.length, fs), d = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) d[i] = x[i] * g;
  current = ctx.createBufferSource(); current.buffer = b; current.connect(ctx.destination); current.start();
  return x.length / fs;
}
export function stop() { try { current?.stop(); } catch { /* ya terminó */ } current = null; }

/** Huella SHA-256 (16 hex) de las muestras, para identificar los datos en el cuaderno. */
export async function fingerprint(x: Float32Array) {
  const h = await crypto.subtle.digest('SHA-256', x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) as ArrayBuffer);
  return Array.from(new Uint8Array(h).slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
