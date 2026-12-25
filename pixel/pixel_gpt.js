/* Pixel v5 en JavaScript pur : petit GPT par caractères, table de n-grammes hachés, « pensée » puis phrase.
   Cache clé/valeur : un seul caractère calculé à chaque pas. Poids 8 bits (pixel_weights.js, objet PIXEL5). Script classique. */
(function (root) {
  var P = PIXEL5, C = P.cfg, D = C.D, H = C.H, HS = D / H, L = C.L, V = C.vocab_size, NC = P.itos.length, MOD = 1000003, W = {};
  (function () {
    var bin = typeof atob === 'function' ? atob(P.b64) : Buffer.from(P.b64, 'base64').toString('binary'), u = new Uint8Array(bin.length);
    for (var i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    P.meta.forEach(function (m) {
      var r = m[1][0], c = m[1][1], s = new Float32Array(u.buffer, m[2], r), q = new Int8Array(u.buffer, m[2] + 4 * r, r * c), f = new Float32Array(r * c);
      for (var a = 0; a < r; a++) for (var b = 0; b < c; b++) f[a * c + b] = q[a * c + b] * s[a];
      W[m[0]] = f;
    });
    P.b64 = null;
  })();
  var stoi = {}; P.itos.forEach(function (c, i) { stoi[c] = i; });
  var SEP = {}; ' ?\n:'.split('').forEach(function (c) { SEP[stoi[c]] = 1; });

  function norm(q) { // même normalisation que train5.norm_q
    q = String(q).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    q = q.replace(/[^a-z0-9?]+/g, ' ').replace(/\s*\?+[\s?]*/g, ' ? ');
    return q.replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function ln(x, w, b, out) {
    var m = 0, v = 0, j, d; for (j = 0; j < D; j++) m += x[j]; m /= D;
    for (j = 0; j < D; j++) { d = x[j] - m; v += d * d; }
    v = 1 / Math.sqrt(v / D + 1e-5); for (j = 0; j < D; j++) out[j] = (x[j] - m) * v * w[j] + b[j];
  }
  function lin(x, w, b, ni, no, out) {
    for (var o = 0; o < no; o++) { var s = b ? b[o] : 0, k = o * ni; for (var i = 0; i < ni; i++) s += x[i] * w[k + i]; out[o] = s; }
  }
  var h = new Float32Array(D), qkv = new Float32Array(3 * D), y = new Float32Array(D), z = new Float32Array(D), m1 = new Float32Array(4 * D);

  function Etat() {
    this.ids = []; this.mot = 77; this.k = []; this.v = [];
    for (var l = 0; l < L; l++) { this.k.push(new Float32Array(C.block * D)); this.v.push(new Float32Array(C.block * D)); }
  }
  Etat.prototype.pas = function (id, veutLogits) {
    var ids = this.ids, t = ids.length, x = new Float32Array(D), j, l, n, u; ids.push(id);
    var tok = W['tok.weight'], pos = W['pos.weight'], ng = W['ng.weight'];
    function ajoute(seau) { for (var a = 0, o = seau * D; a < D; a++) x[a] += ng[o + a]; }
    for (j = 0; j < D; j++) x[j] = tok[id * D + j] + pos[t * D + j];
    C.ordres.forEach(function (o) { // n-gramme qui finit ici ; avant le début, le caractère 0
      var hh = o * 7; for (var k = o - 1; k >= 0; k--) hh = (hh * 131 + (t - k >= 0 ? ids[t - k] : 0) + 1) % MOD;
      ajoute(hh % C.seaux);
    });
    if (SEP[id]) { ajoute(this.mot % C.seaux); this.mot = 77; } else { this.mot = (this.mot * 131 + id + 1) % MOD; ajoute(this.mot % C.seaux); }
    for (l = 0; l < L; l++) {
      var p = 'blocs.' + l + '.', K = this.k[l], VV = this.v[l];
      ln(x, W[p + 'ln1.weight'], W[p + 'ln1.bias'], h); lin(h, W[p + 'qkv.weight'], W[p + 'qkv.bias'], D, 3 * D, qkv);
      K.set(qkv.subarray(D, 2 * D), t * D); VV.set(qkv.subarray(2 * D, 3 * D), t * D); y.fill(0);
      for (n = 0; n < H; n++) {
        var att = [], mx = -Infinity, som = 0, b = n * HS, s;
        for (u = 0; u <= t; u++) { s = 0; for (j = 0; j < HS; j++) s += qkv[b + j] * K[u * D + b + j]; s /= Math.sqrt(HS); att.push(s); if (s > mx) mx = s; }
        for (u = 0; u <= t; u++) { att[u] = Math.exp(att[u] - mx); som += att[u]; }
        for (u = 0; u <= t; u++) { s = att[u] / som; for (j = 0; j < HS; j++) y[b + j] += s * VV[u * D + b + j]; }
      }
      lin(y, W[p + 'proj.weight'], W[p + 'proj.bias'], D, D, z); for (j = 0; j < D; j++) x[j] += z[j];
      ln(x, W[p + 'ln2.weight'], W[p + 'ln2.bias'], h); lin(h, W[p + 'f1.weight'], W[p + 'f1.bias'], D, 4 * D, m1);
      for (j = 0; j < 4 * D; j++) if (m1[j] < 0) m1[j] = 0;
      lin(m1, W[p + 'f2.weight'], W[p + 'f2.bias'], 4 * D, D, z); for (j = 0; j < D; j++) x[j] += z[j];
    }
    if (!veutLogits) return null;
    ln(x, W['ln_f.weight'], W['ln_f.bias'], h); var lg = new Float32Array(V); lin(h, tok, null, D, V, lg); return lg;
  };

  function tire(lg, T) { // parmi les caractères seulement
    var mx = -Infinity, i, s = 0, p = []; for (i = 0; i < NC; i++) if (lg[i] > mx) mx = lg[i];
    for (i = 0; i < NC; i++) { p.push(Math.exp((lg[i] - mx) / T)); s += p[i]; }
    var r = Math.random() * s; for (i = 0; i < NC; i++) { r -= p[i]; if (r <= 0) return i; } return 0;
  }
  function lance(question) {
    var e = new Etat(), p = 'Toi: ' + norm(question) + '\nPixel:', lg, i, k = 0;
    for (i = 0; i < p.length; i++) lg = e.pas(stoi[p[i]], i === p.length - 1);
    for (i = 1; i < P.ints.length; i++) if (lg[NC + i] > lg[NC + k]) k = i;
    return { e: e, k: k, lg0: lg, lg: e.pas(NC + k, true), txt: '', n: 0 };
  }
  function avance(g, T) { // un caractère ; vrai quand la phrase est finie
    var c = tire(g.lg, T); if (P.itos[c] === '\n' || ++g.n > 80) return true;
    g.txt += P.itos[c]; g.lg = g.e.pas(c, true); return false;
  }
  var derniere = '';
  function phrase(question, T) { // évite de redire la même phrase deux fois de suite
    var g; for (var i = 0; i < 4; i++) { g = lance(question); while (!avance(g, T)); if (g.txt.trim() !== derniere) break; }
    derniere = g.txt.trim(); return g;
  }
  function say(question, opts) { return phrase(question, (opts && opts.temperature) || 0.3).txt.trim(); }
  // La phrase est calculée d'un coup (quelques dizaines de ms) puis tapée lettre à lettre : pas de gel de l'animation.
  function sayAsync(question, opts, onChar, onDone) {
    setTimeout(function () {
      var r = say(question, opts), i = 0;
      (function tape() { i = Math.min(r.length, i + 2); if (onChar) onChar(r.slice(0, i)); if (i < r.length) setTimeout(tape, 38); else if (onDone) onDone(r); })();
    }, 350);
  }
  root.PixelGPT = { say: say, sayAsync: sayAsync, lance: lance, norm: norm, cfg: C, ints: P.ints, nc: NC };
})(typeof window !== 'undefined' ? window : globalThis);
