// Bağımlılıksız GIF yazıcı: ortak palet, değişmeyen pikselleri atlayan kareler, LZW sıkıştırma.
// Kare: { px: Uint32Array (0xBBGGRR), sure: saniyenin yüzde biri }

const uzak = (a, b) => { const r = (a & 255) - (b & 255), g = ((a >> 8) & 255) - ((b >> 8) & 255), m = ((a >> 16) & 255) - ((b >> 16) & 255); return r * r * 3 + g * g * 5 + m * m * 2; };

// Ağırlıklı orta kesim. Ağırlık piksel sayısının kareköküdür: az yer kaplayan altın ve kıvılcım renkleri kaybolmaz.
export function palet(kareler, n = 255) {
  const say = new Map();
  for (const { px } of kareler) for (const c of px) say.set(c, (say.get(c) || 0) + 1);
  const renk = [...say].map(([c, k]) => ({ k: [c & 255, (c >> 8) & 255, (c >> 16) & 255], w: Math.sqrt(k) }));
  const kutu = l => {
    let en = 0, eks = 0, w = 0;
    for (let e = 0; e < 3; e++) { let a = 255, b = 0; for (const r of l) { a = Math.min(a, r.k[e]); b = Math.max(b, r.k[e]); } if ((b - a) * [3, 5, 2][e] > en) { en = (b - a) * [3, 5, 2][e]; eks = e; } }
    for (const r of l) w += r.w;
    return { l, eks, w, puan: l.length > 1 ? en * Math.sqrt(w) : 0 };
  };
  const kutular = [kutu(renk)];
  while (kutular.length < n) {
    let i = 0; kutular.forEach((k, j) => { if (k.puan > kutular[i].puan) i = j; });
    const k = kutular[i]; if (!k.puan) break;
    k.l.sort((a, b) => a.k[k.eks] - b.k[k.eks]);
    let t = 0, c = 0; while (c < k.l.length - 2 && t + k.l[c].w < k.w / 2) t += k.l[c++].w;
    c = Math.max(1, c); kutular.splice(i, 1, kutu(k.l.slice(0, c)), kutu(k.l.slice(c)));
  }
  const renkler = kutular.map(({ l, w }) => { const o = [0, 0, 0]; for (const r of l) for (let e = 0; e < 3; e++) o[e] += r.k[e] * r.w / w; return Math.round(o[0]) | Math.round(o[1]) << 8 | Math.round(o[2]) << 16; });
  const no = new Map();
  for (const c of say.keys()) { let en = Infinity, s = 0; renkler.forEach((r, i) => { const d = uzak(c, r); if (d < en) { en = d; s = i; } }); no.set(c, s); }
  return { renkler, no };
}

const TABLO = new Int16Array(4096 * 256);
function lzw(px, yaz) {
  let tampon = 0, bit = 0, boy = 9, sonraki = 258, blok = [];
  const bayt = b => { blok.push(b); if (blok.length === 255) { yaz(255, ...blok); blok = []; } };
  const kod = k => { tampon |= k << bit; bit += boy; while (bit >= 8) { bayt(tampon & 255); tampon >>>= 8; bit -= 8; } };
  TABLO.fill(-1); kod(256);
  let on = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = on * 256 + px[i], v = TABLO[k];
    if (v >= 0) { on = v; continue; }
    kod(on);
    if (sonraki < 4096) { TABLO[k] = sonraki; if (sonraki++ === 1 << boy) boy++; }
    else { kod(256); TABLO.fill(-1); sonraki = 258; boy = 9; }
    on = px[i];
  }
  kod(on); kod(257); if (bit) bayt(tampon & 255);
  if (blok.length) yaz(blok.length, ...blok);
  yaz(0);
}

export function gif({ W, H, kat = 2, renk = 255, kareler }) {
  const { renkler, no } = palet(kareler, renk), BOS = 255, parca = [];
  let ara = []; const yaz = (...b) => { for (const x of b) ara.push(x); if (ara.length > 60000) { parca.push(Buffer.from(ara)); ara = []; } };
  const iki = n => [n & 255, n >> 8];
  yaz(...Buffer.from('GIF89a'), ...iki(W * kat), ...iki(H * kat), 0xf7, 0, 0);
  for (let i = 0; i < 256; i++) { const c = renkler[i] ?? 0; yaz(c & 255, (c >> 8) & 255, (c >> 16) & 255); }
  yaz(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  const cikan = []; let once = null;
  for (const { px, sure } of kareler) {
    const im = Uint8Array.from(px, c => no.get(c));
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let i = 0; i < im.length; i++) if (!once || im[i] !== once[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { cikan.at(-1).sure += sure; continue; }      // hiçbir piksel değişmedi: önceki kare uzar
    cikan.push({ im, once, sure, x0, x1, y0, y1 }); once = im;
  }
  for (const { im, once, sure, x0, x1, y0, y1 } of cikan) {
    const w = (x1 - x0 + 1) * kat, h = (y1 - y0 + 1) * kat, d = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + ((y / kat) | 0)) * W + x0 + ((x / kat) | 0); d[y * w + x] = once && once[i] === im[i] ? BOS : im[i]; }
    yaz(0x21, 0xf9, 4, 1 << 2 | (once ? 1 : 0), ...iki(sure), BOS, 0);
    yaz(0x2c, ...iki(x0 * kat), ...iki(y0 * kat), ...iki(w), ...iki(h), 0, 8);
    lzw(d, yaz);
  }
  yaz(0x3b); parca.push(Buffer.from(ara));
  return Buffer.concat(parca);
}
