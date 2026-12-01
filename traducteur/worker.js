import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/+esm';
env.allowLocalModels = false;
const pipes = new Map();
async function getPipe(lang) {
  if (!pipes.has(lang)) {
    pipes.set(lang, pipeline('translation', 'Xenova/opus-mt-' + lang + '-en', {
      dtype: 'q8',
      progress_callback: (p) => { if (p && p.status === 'progress') postMessage({ type: 'load', lang, pct: Math.round(p.progress || 0), file: p.file }); }
    }));
  }
  return pipes.get(lang);
}
// Découpe un texte en lignes puis en morceaux courts (le modèle plafonne à 512 jetons) ; espaces et retours à la ligne conservés.
function pieces(text, max) {
  const lines = text.split(/(\n)/).map((line) => {
    if (line === '\n' || !line.trim()) return { keep: line };
    const lead = line.match(/^\s*/)[0], trail = line.match(/\s*$/)[0];
    const core = line.slice(lead.length, line.length - trail.length);
    const chunks = [];
    let cur = '';
    for (const sent of core.split(/(?<=[.!?。！？;])\s+/)) {
      if (cur && (cur.length + sent.length + 1) > max) { chunks.push(cur); cur = ''; }
      cur = cur ? cur + ' ' + sent : sent;
      while (cur.length > max * 1.6) {
        let cut = cur.lastIndexOf(' ', max); if (cut < 40) cut = max;
        chunks.push(cur.slice(0, cut)); cur = cur.slice(cut).trim();
      }
    }
    if (cur) chunks.push(cur);
    return { lead, trail, chunks, out: [] };
  });
  return lines;
}
async function translateOne(texts, lang) {
  const pipe = await getPipe(lang);
  const plans = texts.map((t) => pieces(t, 350));
  const jobs = [];
  plans.forEach((lines) => lines.forEach((l) => { if (l.chunks) l.chunks.forEach((c, k) => jobs.push({ l, k, s: c })); }));
  const B = 8;
  for (let k = 0; k < jobs.length; k += B) {
    const slice = jobs.slice(k, k + B);
    const res = await pipe(slice.map((x) => x.s), { max_new_tokens: 400, num_beams: 1 });
    const arr = Array.isArray(res) ? res : [res];
    slice.forEach((x, n) => { x.l.out[x.k] = (arr[n] && arr[n].translation_text) || x.s; });
  }
  return plans.map((lines) => lines.map((l) => (l.chunks ? l.lead + l.out.join(' ') + l.trail : l.keep)).join(''));
}
onmessage = async (e) => {
  const { id, lang, texts } = e.data;
  try { postMessage({ type: 'done', id, texts: await translateOne(texts, lang) }); }
  catch (err) { postMessage({ type: 'error', id, message: String(err && err.message || err) }); }
};
