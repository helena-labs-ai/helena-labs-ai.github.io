/* Pixel GPT en JavaScript pur : même calcul que model.py (pre-LN, attention causale, GELU exact).
   Dépend de pixel_weights.js (PIXEL_CFG, PIXEL_CHARS, PIXEL_META, PIXEL_B64). Script classique, sans module. */
(function (root) {
  function b64ToF32(b64) {
    var bin = (typeof atob === 'function') ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    var n = bin.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return new Float32Array(u8.buffer);
  }
  var all = b64ToF32(PIXEL_B64), W = {};
  PIXEL_META.forEach(function (m) {
    var size = 1; m[1].forEach(function (d) { size *= d; });
    W[m[0]] = all.subarray(m[2], m[2] + size);
  });
  var C = PIXEL_CFG, D = C.n_embd, H = C.n_head, HS = D / H, V = C.vocab_size, L = C.n_layer;
  var stoi = {}; for (var i = 0; i < PIXEL_CHARS.length; i++) stoi[PIXEL_CHARS[i]] = i;

  function erf(x) { // Abramowitz-Stegun 7.1.26 est trop approximatif ; version haute précision (Numerical Recipes erfc Chebyshev)
    var z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? 1 - r : r - 1;
  }
  function gelu(x) { return 0.5 * x * (1 + erf(x * 0.7071067811865476)); }

  function layerNorm(x, T, w, b, out) {
    for (var t = 0; t < T; t++) {
      var o = t * D, mean = 0, v = 0, j;
      for (j = 0; j < D; j++) mean += x[o + j];
      mean /= D;
      for (j = 0; j < D; j++) { var d = x[o + j] - mean; v += d * d; }
      var inv = 1 / Math.sqrt(v / D + 1e-5);
      for (j = 0; j < D; j++) out[o + j] = (x[o + j] - mean) * inv * w[j] + b[j];
    }
  }
  // out[t, o] = sum_i x[t, i] * w[o, i] + b[o]   (w : [nout, nin] comme nn.Linear)
  function linear(x, T, nin, w, b, nout, out) {
    for (var t = 0; t < T; t++) {
      var xo = t * nin, oo = t * nout;
      for (var o = 0; o < nout; o++) {
        var s = b ? b[o] : 0, wo = o * nin;
        for (var i = 0; i < nin; i++) s += x[xo + i] * w[wo + i];
        out[oo + o] = s;
      }
    }
  }

  function forward(ids) { // renvoie les logits de la dernière position
    var T = ids.length, x = new Float32Array(T * D), j, t;
    for (t = 0; t < T; t++) for (j = 0; j < D; j++) x[t * D + j] = W['tok.weight'][ids[t] * D + j] + W['pos.weight'][t * D + j];
    var h = new Float32Array(T * D), qkv = new Float32Array(T * 3 * D), y = new Float32Array(T * D),
        pr = new Float32Array(T * D), m1 = new Float32Array(T * 4 * D), m2 = new Float32Array(T * D), att = new Float32Array(T);
    for (var l = 0; l < L; l++) {
      var p = 'blocks.' + l + '.';
      layerNorm(x, T, W[p + 'ln1.weight'], W[p + 'ln1.bias'], h);
      linear(h, T, D, W[p + 'attn.qkv.weight'], W[p + 'attn.qkv.bias'], 3 * D, qkv);
      for (var hd = 0; hd < H; hd++) {
        for (t = 0; t < T; t++) {
          var qo = t * 3 * D + hd * HS, mx = -Infinity, s;
          for (var u = 0; u <= t; u++) {
            var ko = u * 3 * D + D + hd * HS; s = 0;
            for (j = 0; j < HS; j++) s += qkv[qo + j] * qkv[ko + j];
            s /= Math.sqrt(HS); att[u] = s; if (s > mx) mx = s;
          }
          var sum = 0; for (u = 0; u <= t; u++) { att[u] = Math.exp(att[u] - mx); sum += att[u]; }
          for (j = 0; j < HS; j++) {
            var acc = 0;
            for (u = 0; u <= t; u++) acc += att[u] * qkv[u * 3 * D + 2 * D + hd * HS + j];
            y[t * D + hd * HS + j] = acc / sum;
          }
        }
      }
      linear(y, T, D, W[p + 'attn.proj.weight'], W[p + 'attn.proj.bias'], D, pr);
      for (j = 0; j < T * D; j++) x[j] += pr[j];
      layerNorm(x, T, W[p + 'ln2.weight'], W[p + 'ln2.bias'], h);
      linear(h, T, D, W[p + 'mlp.0.weight'], W[p + 'mlp.0.bias'], 4 * D, m1);
      for (j = 0; j < T * 4 * D; j++) m1[j] = gelu(m1[j]);
      linear(m1, T, 4 * D, W[p + 'mlp.2.weight'], W[p + 'mlp.2.bias'], D, m2);
      for (j = 0; j < T * D; j++) x[j] += m2[j];
    }
    var last = new Float32Array(D), hf = new Float32Array(T * D);
    layerNorm(x, T, W['ln_f.weight'], W['ln_f.bias'], hf);
    for (j = 0; j < D; j++) last[j] = hf[(T - 1) * D + j];
    var logits = new Float32Array(V);
    linear(last, 1, D, W['head.weight'], null, V, logits);
    return logits;
  }

  function sample(logits, temperature, topK) {
    var n = V, idx = [], i;
    for (i = 0; i < n; i++) idx.push(i);
    var T = Math.max(temperature, 1e-5), sc = new Float64Array(n);
    for (i = 0; i < n; i++) sc[i] = logits[i] / T;
    idx.sort(function (a, b) { return sc[b] - sc[a]; });
    var keep = idx.slice(0, topK || n), mx = sc[keep[0]], ps = [], sum = 0;
    keep.forEach(function (k) { var e = Math.exp(sc[k] - mx); ps.push(e); sum += e; });
    var r = Math.random() * sum, a = 0;
    for (i = 0; i < keep.length; i++) { a += ps[i]; if (r <= a) return keep[i]; }
    return keep[0];
  }

  // Renvoie la réponse de Pixel (texte). Même prompt et même arrêt que generate.py.
  function say(question, opts) {
    opts = opts || {};
    var temperature = opts.temperature == null ? 0.7 : opts.temperature, maxNew = opts.maxNew || 220;
    var prompt = 'Toi: ' + question + '\nPixel:', ids = [];
    for (var i = 0; i < prompt.length; i++) ids.push(stoi[prompt[i]] == null ? 0 : stoi[prompt[i]]);
    var start = ids.length, nl = stoi['\n'];
    for (var n = 0; n < maxNew; n++) {
      var win = ids.slice(-C.block_size);
      ids.push(sample(forward(win), temperature, 20));
      if (ids.length >= 2 && ids[ids.length - 1] === nl && ids[ids.length - 2] === nl) break;
    }
    var out = ''; for (i = start; i < ids.length; i++) out += PIXEL_CHARS[ids[i]];
    return out.trim();
  }


  // Version asynchrone : un caractère à la fois, en rendant la main au navigateur entre chaque
  // (l'animation de Pixel ne gèle pas). onChar(texteSoFar) est appelé à chaque caractère.
  function sayAsync(question, opts, onChar, onDone) {
    opts = opts || {};
    var temperature = opts.temperature == null ? 0.7 : opts.temperature, maxNew = opts.maxNew || 220;
    var prompt = 'Toi: ' + question + '\nPixel:', ids = [];
    for (var i = 0; i < prompt.length; i++) ids.push(stoi[prompt[i]] == null ? 0 : stoi[prompt[i]]);
    var start = ids.length, nl = stoi['\n'], n = 0;
    function text() { var o = ''; for (var k = start; k < ids.length; k++) o += PIXEL_CHARS[ids[k]]; return o; }
    function step() {
      ids.push(sample(forward(ids.slice(-C.block_size)), temperature, 20));
      n++;
      var end = n >= maxNew || (ids.length >= 2 && ids[ids.length - 1] === nl && ids[ids.length - 2] === nl);
      if (onChar) onChar(text().trim());
      if (end) { if (onDone) onDone(text().trim()); } else setTimeout(step, 0);
    }
    setTimeout(step, 0);
  }

  root.PixelGPT = { forward: forward, say: say, sayAsync: sayAsync, stoi: stoi, chars: PIXEL_CHARS, cfg: C };
})(typeof window !== 'undefined' ? window : globalThis);
