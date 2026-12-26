// Günlük iş: katkı takvimini GitHub'dan okur, oyunun fiziğiyle kazıyı çizer, GIF olarak yazar.
//   node maden/uret.mjs <çıktı.gif> [ornek.json]     ornek.json verilirse GitHub'a sorulmaz
// Ortam: OYUN = sitenin deposu, KIM = GitHub kullanıcı adı, GITHUB_TOKEN = işin geçici anahtarı
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gif } from './gif.mjs';
import { kaz } from './sahne.mjs';

async function takvim(kim, anahtar) {
  if (!kim || !anahtar) throw new Error('KIM ve GITHUB_TOKEN gerekli');
  const query = 'query($kim:String!){user(login:$kim){contributionsCollection{contributionCalendar{weeks{contributionDays{date weekday contributionCount contributionLevel}}}}}}';
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${anahtar}`, 'content-type': 'application/json', 'user-agent': 'katki-madeni' }, body: JSON.stringify({ query, variables: { kim } }) });
  const j = await r.json().catch(() => ({}));
  const weeks = j.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!r.ok || !weeks) throw new Error(`GitHub takvimi vermedi (${r.status}): ${JSON.stringify(j.errors ?? j.message ?? j).slice(0, 300)}`);
  return weeks;
}

const [cikti = 'cikti/katki-madeni.gif', ornek] = process.argv.slice(2);
const oyun = f => import(pathToFileURL(resolve(process.env.OYUN || 'oyun', 'src', f)));
const haftalar = (ornek ? JSON.parse(await readFile(ornek, 'utf8')) : await takvim(process.env.KIM, process.env.GITHUB_TOKEN)).map(h => h.contributionDays).filter(h => h.length).slice(-54);
if (haftalar.length < 50) throw new Error(`Takvim eksik geldi: ${haftalar.length} hafta`);

const [{ Sim, M, KIND, STATIC, POWDER }, { Car }, A] = await Promise.all(['sim.js', 'cars.js', 'art.js'].map(oyun));
const { W, H, kareler, toplam, etkin, gun } = kaz({ Sim, M, KIND, STATIC, POWDER, Car, A }, haftalar);
const dosya = gif({ W, H, renk: 112, kareler });
await mkdir(dirname(resolve(cikti)), { recursive: true });
await writeFile(cikti, dosya);
console.log(`${gun} gün, ${etkin} günde ${toplam} katkı → ${kareler.length} kare, ${(dosya.length / 1e6).toFixed(2)} MB: ${cikti}`);
