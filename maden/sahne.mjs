// Katkı takvimini, oyunun kendi fiziğiyle kazılan bir kömür damarına çevirir.
// Her kutu bir gün: katkı yapılan günler altın, gerisi kömür. Aynı veri hep aynı kareleri verir.
import { RAKAM, KATKI, YIL, kucuk, bas } from './yazi.mjs';

const G = 464, H = 84;                       // görünen alan, hücre
const OX = 80, W = OX + G + 150;             // araç iki yandan girip çıkabilsin
const ADIM = 7, KUTU = 6, UST = 20, ZEMIN = UST + ADIM * 7;
const DUR = OX + 40;                         // aracın kazıdan önce beklediği yer
const TIK = 4;                               // kare başına simülasyon adımı
const AYLAR = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'];
const SEVIYE = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

export function kaz({ Sim, M, KIND, STATIC, POWDER, Car, A }, haftalar) {
  const { P, pick, h2, vn, fbm, bayer, glow, hex, ramp } = A;
  const KOMUR = ramp('0b0c12 151721 212532 303748 434d62 5f6c84'), ATES = ramp('fff0a0 ffd050 ffa030 f06a1c').map(glow), ZAP = ['5fd0ff', 'b8f0ff', 'ffffff'].map(c => glow(hex(c)));
  const sim = new Sim(W, H, 20260), { mat, col, charge } = sim;
  const bg = new Uint32Array(W * H), gunNo = new Int16Array(W * H).fill(-1);
  const ic = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const B = (x, y, c) => { if (ic(x |= 0, y |= 0)) bg[y * W + x] = c; };
  const koy = (m, x, y, c) => { if (ic(x |= 0, y |= 0)) { mat[y * W + x] = m; col[y * W + x] = c; } };

  // ---- maden: kaya, kömür izleri, direkler, döşeme
  A.rock(B, 0, 0, W, H, P.rock, { seed: 21, gain: 0.62, bias: -0.04 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const b = (y - x * 0.22 + fbm(x, y, 60, 5) * 60 + 236) % 118;
    if (b < 26 + vn(x, y, 20, 6) * 16) B(x, y, h2(x, y, 3) > 0.988 ? P.coal[5] : pick(P.coal, A.rockShade(x, y, 40) * 0.72, x, y));
  }
  const n = haftalar.length, X0 = OX + G - 6 - n * ADIM;
  for (const x of [OX + 2, X0 + 17 * ADIM, X0 + 36 * ADIM]) A.beam(B, x, 0, x + 8, ZEMIN, P.wood, x);
  A.beam(B, 0, 0, W, 6, P.wood, 3);
  A.ashlar((x, y, c) => koy(M.STONE, x, y, c), 0, ZEMIN, W, H, P.rock, { bw: 26, bh: 10, seed: 92, base: 0.42 });
  for (let x = 0; x < W; x++) {
    for (let j = 0; j < 6; j++) koy(M.STONE, x, ZEMIN + j, pick(P.rock, [0.98, 0.78, 0.55, 0.22, 0.62, 0.1][j] + (j === 4 ? Math.sin(x * 0.7) * 0.2 : 0) + (vn(x, 2, 9, 3) - 0.5) * 0.16, x, j));
    koy(M.STONE, x, ZEMIN - 1, P.cold[x % 9 < 3 ? 2 : 5]);                                   // ray
    for (let j = 0; j < 2; j++) koy(M.GOLD, x, ZEMIN + 9 + j, P.gold[j ? 2 : 4]);            // döşemeye gömülü altın devre
    if (x % 46 === 8) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.hypot(a, b) < 2.5) koy(M.GOLD, x + a, ZEMIN + 9 + b, a || b ? P.gold[a + b < 0 ? 5 : 3] : P.gold[0]);
  }

  // ---- damar: takvimin kendisi
  const gunler = [];
  haftalar.forEach((hafta, k) => hafta.forEach(g => {
    const x0 = X0 + k * ADIM, y0 = UST + g.weekday * ADIM, sv = SEVIYE[g.contributionLevel] ?? 0, no = gunler.length;
    gunler.push({ x: x0 + 3, y: y0 + 3, sayi: g.contributionCount, sv, k, bulundu: false });
    for (let j = 0; j < ADIM; j++) for (let i = 0; i < ADIM; i++) {
      const x = x0 + i, y = y0 + j; if (y >= ZEMIN - 1) continue;
      if (i >= KUTU || j >= KUTU) { koy(M.STONE, x, y, KOMUR[0]); continue; }
      const kenar = (i === 0 || j === 0 ? 0.2 : 0) - (i === KUTU - 1 || j === KUTU - 1 ? 0.2 : 0);
      const altin = sv === 4 || sv && Math.abs(i - j + (h2(x, y, 7) - 0.5) * 1.6) < sv * 1.25;
      if (altin) { koy(M.GOLD, x, y, pick(P.gold, 0.66 + kenar * 0.9 + (h2(x, y, 8) - 0.5) * 0.16, x, y)); gunNo[y * W + x] = no; }
      else koy(M.STONE, x, y, pick(KOMUR, 0.5 + kenar + (h2(k, g.weekday, 9) - 0.5) * 0.24 + (fbm(x, y, 8, 4) - 0.5) * 0.5, x, y));
    }
  }));
  const toplam = gunler.reduce((a, g) => a + g.sayi, 0), etkin = gunler.filter(g => g.sayi).length;
  const taze = { mat: mat.slice(), col: col.slice() };

  // ay adları: ayın ilk haftasının üstüne
  const ay = haftalar.map(h => +h[0].date.slice(5, 7) - 1), adlar = [];
  ay.forEach((a, k) => { if (k && a === ay[k - 1]) return; if (adlar.length && k - adlar.at(-1).k < 3) adlar.pop(); adlar.push({ a, k }); });
  for (const { a, k } of adlar) if (k <= n - 3) { kucuk(B, AYLAR[a], X0 + k * ADIM + 1, 12, P.coal[0]); kucuk(B, AYLAR[a], X0 + k * ADIM, 11, glow(hex('9c8f78'))); }

  // ---- ışık: oyundaki hesabın aynısı (çeyrek çözünürlük, komşuya yayılma)
  const LW = G / 4, LH = H / 4, L = new Float32Array(LW * LH * 3), dolu = new Uint8Array(LW * LH);
  const lum = (x, y, r, g, b) => { const i = (x - OX) >> 2, j = y >> 2; if (i < 0 || j < 0 || i >= LW || j >= LH) return; const k = (j * LW + i) * 3; L[k] = Math.min(2.6, L[k] + r); L[k + 1] = Math.min(2.6, L[k + 1] + g); L[k + 2] = Math.min(2.6, L[k + 2] + b); };
  const yay = () => {
    const st = LW * 3, cek = (k, j, f) => { for (let e = 0; e < 3; e++) { const v = L[j + e] * f; if (v > L[k + e]) L[k + e] = v; } };
    for (let tur = 0; tur < 2; tur++) for (let yy = 0; yy < LH; yy++) for (let xx = 0; xx < LW; xx++) {
      const y = tur ? LH - 1 - yy : yy, m = y * LW + (tur ? LW - 1 - xx : xx), k = m * 3, a = dolu[m] > 8 ? 0.8 : 1, e = tur ? -1 : 1, geri = -3 * e, ust = -st * e;
      if (xx) cek(k, k + geri, 0.89 * a);
      if (yy) { cek(k, k + ust, 0.89 * a); if (xx) cek(k, k + ust + geri, 0.848 * a); if (xx < LW - 1) cek(k, k + ust - geri, 0.848 * a); }
    }
  };

  // ---- olaylar
  let car = new Car(sim, { kind: 'gaca', x: DUR, floor: ZEMIN, x0: 0, x1: W }), t = 0, sayac = toplam, parla = 0, sonParla = -99;
  car.rider = true; for (let i = 0; i < 30; i++) car.step();
  const paralar = [], adet = Math.max(2, Math.min(14, Math.round(500 / Math.max(1, etkin))));
  const bul = no => {                        // bir günün altınına ilk dokunuş: paralar sayaca uçar, devre şimşek taşır
    const g = gunler[no]; if (!g || g.bulundu) return; g.bulundu = true;
    for (let i = 0; i < adet; i++) paralar.push({ x: g.x + (h2(i, no) - 0.5) * 8, y: g.y + (h2(no, i) - 0.5) * 8, yay: 10 + h2(i, no, 2) * 22, t: -i * 2, sure: 34 + (g.x - OX) * 0.05, art: Math.floor((i + 1) * g.sayi / adet) - Math.floor(i * g.sayi / adet) });
    if (!sim.live.length) sim.shock(Math.round(car.x), ZEMIN + 9, 2);
  };
  const kopar = (x, y, tane, vx, vy) => {
    const i = y * W + x; if (KIND[mat[i]] !== STATIC) return;
    const altin = mat[i] === M.GOLD, c = col[i]; if (altin) bul(gunNo[i]);
    sim.put(x, y, M.AIR, 0);
    if (sim.rnd() < (altin ? 0.9 : tane)) { if (vx === undefined && sim.rnd() < 0.6) sim.put(x, y, altin ? M.SAND : M.RUBBLE, c); else sim.emit(x, y, vx ?? (sim.rnd() - 0.5) * 1.4, vy ?? sim.rnd() * 0.6, altin ? M.SAND : M.RUBBLE, c); }
  };
  const kazi = () => {
    const burun = Math.round(car.x) + 34, tavan = Math.round(car.y) - 31;
    for (let y = tavan; y < ZEMIN - 1; y++) for (let x = burun - 3, s = burun + 2 + (vn(y, t * 0.3, 4, 3) * 7 | 0); x <= s; x++) if (KIND[mat[y * W + x]] === STATIC) {
      kopar(x, y, y > ZEMIN - 14 ? 0.05 : 0.17, -1.2 - sim.rnd() * 2, -0.4 - sim.rnd() * 1.5);
      if (sim.rnd() < 0.05) sim.emit(x - 1, y, -0.8 - sim.rnd() * 2, -0.6 - sim.rnd() * 1.6, M.EMBER, ATES[sim.rnd() * 4 | 0], 10 + sim.rnd() * 10, 1);
    }
    for (let x = burun - 68; x <= burun + 1; x++) for (let y = tavan; y < ZEMIN - 3; y++) {      // altına dolan molozu geriye savurur, yoksa kendi yığınına tırmanır
      const i = y * W + x; if (KIND[mat[i]] !== POWDER) continue;
      const m = mat[i], c = col[i]; sim.put(x, y, M.AIR, 0); sim.emit(x, y, -2.2 - sim.rnd() * 1.6, -0.5 - sim.rnd() * 1.2, m, c);
    }
    const arka = car.x - 34;                 // tavan, araç geçtikten sonra kutu kutu çöker
    for (let k = 0; k < n; k++) for (let r = 0; r < 7; r++) {
      const x0 = X0 + k * ADIM, y0 = UST + r * ADIM; if (arka < x0 + ADIM + 5 + h2(k, r, 12) * 22) continue;
      for (let j = ADIM - 1; j >= 0; j--) for (let i = 0; i < ADIM; i++) if (y0 + j < ZEMIN - 1) kopar(x0 + i, y0 + j, 0.5);
    }
  };

  // ---- çizim
  const v = new Uint32Array(W * H), put = (x, y, c) => { if (ic(x, y)) v[y * W + x] = c; };
  const yaziBoyu = [...String(toplam)].reduce((a, r) => a + RAKAM[r][0].length, 0), YX = OX + 15;
  const sayacYaz = (cizici, deger) => {
    const s = String(deger), en = [...s].reduce((a, r) => a + RAKAM[r][0].length, 0); let x = YX + yaziBoyu - en;
    for (const r of s) { bas(cizici, RAKAM[r], x + 1, 8, () => P.gold[0]); bas(cizici, RAKAM[r], x, 7, (i, j) => glow(P.gold[parla ? 6 : j < 7 ? 5 : j < 11 ? 5 - (bayer(i, j) > 0.5) : 4])); x += RAKAM[r][0].length; }
  };
  const kareler = [], kare = sure => {
    L.fill(0); dolu.fill(0);
    for (let y = 0; y < H; y++) for (let x = OX; x < OX + G; x++) {
      const i = y * W + x, m = mat[i]; let c = m ? col[i] : bg[i];
      if (m && KIND[m] === STATIC) dolu[(y >> 2) * LW + ((x - OX) >> 2)]++;
      if (m === M.GOLD && y < ZEMIN) { const q = (x + y * 2 - t * 3 + 9000) % 260; if (q < 7) c = glow(P.gold[6]); }
      else if (m === M.SAND && h2(x, y, t >> 4) > 0.95) c = glow(P.gold[6]);
      if (charge[i]) { c = ZAP[(charge[i] + x + t) % 3]; lum(x, y, 0.05, 0.14, 0.2); }
      v[i] = c;
    }
    lum(OX + 44, 22, 0.75, 0.6, 0.4);
    for (const g of gunler) if (g.sv && mat[g.y * W + g.x] === M.GOLD) lum(g.x, g.y, 0.2 + g.sv * 0.1, 0.13 + g.sv * 0.07, 0.03 + g.sv * 0.02);
    sayacYaz(put, sayac); bas(put, KATKI, YX + yaziBoyu + 3, 13, () => glow(P.bone[4])); bas(put, YIL, YX, 26, () => glow(P.bone[2]));
    car.draw(put, lum, t);
    for (let k = 0; k < sim.pn; k++) { const x = Math.floor(sim.px[k]), y = Math.floor(sim.py[k]); put(x, y, sim.pc[k]); if (sim.pfx[k]) lum(x, y, 0.07, 0.05, 0.02); }
    for (const p of paralar) if (p.t > 0) for (let q = 3; q >= 0; q--) {
      const [x, y] = yol(p, Math.max(0, p.t - q * 1.6)); put(x, y, glow(P.gold[6 - q])); if (q < 2) { put(x + 1, y, glow(P.gold[5 - q])); put(x, y + 1, glow(P.gold[4 - q])); } if (!q) lum(x, y, 0.35, 0.26, 0.1);
    }
    yay();
    const px = new Uint32Array(G * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < G; x++) {
      const c = v[y * W + OX + x], a = c >>> 24, fx = Math.max(0, Math.min(LW - 1, (x + 0.5) / 4 - 0.5)), fy = Math.max(0, Math.min(LH - 1, (y + 0.5) / 4 - 0.5)), ix = Math.min(LW - 2, fx | 0), iy = Math.min(LH - 2, fy | 0), dx = fx - ix, dy = fy - iy, k = (iy * LW + ix) * 3, st = LW * 3;
      let o = 0;
      for (let e = 0; e < 3; e++) {
        const isik = ORTAM[e] + 0.95 * ((L[k + e] * (1 - dx) + L[k + 3 + e] * dx) * (1 - dy) + (L[k + st + e] * (1 - dx) + L[k + st + 3 + e] * dx) * dy), r = ((c >> (e * 8)) & 255) / 255;
        let s = a < 192 ? r * 1.04 + Math.max(isik - 1, 0) * 0.05 : r * isik + isik * isik * 0.018;
        s = Math.max(0, Math.min(1, s)) ** 0.94; s = Math.max(0, Math.min(1, Math.floor(s * TON + 0.5 + (bayer(x, y) - 0.5) * 0.9) / TON));
        o |= Math.round(s * 255) << (e * 8);
      }
      px[y * G + x] = o;
    }
    kareler.push({ px, sure });
  };
  const yol = (p, t) => { const u = Math.min(1, t / p.sure), e = u * u * (3 - 2 * u), hx = YX + yaziBoyu / 2, hy = 17; return [Math.round(p.x + (hx - p.x) * e), Math.round(Math.max(3, p.y + (hy - p.y) * e - Math.sin(u * Math.PI) * p.yay))]; };

  // ---- akış
  kare(150);                                 // ilk kare: bütün takvim ve toplam okunur
  for (let son = 0; son < 56 && t < 900;) {  // kazı
    t++; if (parla) parla--;
    if (t === 5 && toplam) { sayacYaz((x, y, c) => { if (c >>> 24 === 128 && sim.at(x, y) === M.AIR) sim.put(x, y, M.SAND, (c | 0xff000000) >>> 0); }, sayac); sayac = 0; }
    if (car.x - 34 < OX + G + 36) { car.step({ dir: car.v < (car.turbo ? 1.75 : 1.35) ? 1 : 0 }); kazi(); } else if (!paralar.length) son++;
    sim.step(0, H - 1);
    for (let i = paralar.length - 1; i >= 0; i--) { const p = paralar[i]; if (++p.t >= p.sure) { sayac += p.art; if (p.art && t - sonParla > 20) { parla = 6; sonParla = t; } paralar.splice(i, 1); } }
    if (t % TIK === 0) kare(7);
  }
  if (sayac !== toplam) throw new Error(`Sayaç tutmadı: ${sayac} / ${toplam}`);
  parla = 0; kare(170);
  car = new Car(sim, { kind: 'gaca', x: DUR - 80, floor: ZEMIN, x0: 0, x1: W }); car.rider = true;
  for (let q = 1, N = 40; q <= N; q++) {     // yeni gün: damar yeniden örülür, araç başa döner
    t++; sim.pn = 0; const dalga = Math.min(W, Math.round(q / (N - 4) * (OX + G)));
    for (let y = 0; y < H; y++) for (let x = 0; x < (q > N - 4 ? W : dalga); x++) { const i = y * W + x; mat[i] = taze.mat[i]; col[i] = taze.col[i]; charge[i] = 0; }
    sim.live = []; if (q <= N - 4) sim.step(0, H - 1);
    const u = 1 - (1 - q / N) ** 2; car.x = DUR - 80 * (1 - u); car.roll = (car.x - DUR) / 7; for (const w of car.w) { w.y = ZEMIN - 2; w.on = true; } car.bob = 0;
    if (q % TIK === 0 && q < N) { if (q <= N - 4) for (let y = UST; y < ZEMIN - 1; y++) if (h2(y, q) > 0.3) sim.emit(dalga + (h2(q, y) * 4 | 0), y, 0, 0, M.EMBER, ATES[h2(y, q, 3) * 4 | 0], 2, 1); kare(7); }
  }
  return { W: G, H, kareler, toplam, etkin, gun: gunler.length };
}
const ORTAM = [0.84, 0.8, 0.84], TON = 34;
