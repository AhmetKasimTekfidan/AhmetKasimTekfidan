# Katkı madeni

![The Gaca, katkı takvimi olan kömür damarını kazıyor](https://raw.githubusercontent.com/AhmetKasimTekfidan/AhmetKasimTekfidan/animasyon/katki-madeni.gif)

Damardaki her kutu bir gün. Katkı yapılan günler altın, gerisi kömür: gün ne kadar yoğunsa altın o kadar çok. Sayaç, son bir yılın toplamını kazıldıkça sayar.

## Nasıl çalışıyor?

Her sabah 06.23 civarında GitHub'ın kendi bilgisayarlarından biri şu dört adımı yapar:

1. [Siteyi](https://ahmetkasimtekfidan.github.io) oluşturan oyunun kodunu indirir.
2. Katkı takvimini GitHub'dan okur.
3. The Gaca'yı takvimin içinden sürer. Kömürün dökülmesi, aracın sarsılması ve ışık oyundaki kodla hesaplanır.
4. Görüntüyü `animasyon` dalına koyar. Profil sayfası onu oradan gösterir.

Takvim okunamazsa ya da sayaç toplamı tutturamazsa iş durur, profilde bir önceki görüntü kalır.

| Dosya | Görevi |
|---|---|
| [`katki-madeni.yml`](../.github/workflows/katki-madeni.yml) | Günlük işin saati ve adımları |
| [`uret.mjs`](uret.mjs) | Takvimi okur, dosyayı yazar |
| [`sahne.mjs`](sahne.mjs) | Damarı kurar, kazıyı yönetir, kareleri çizer |
| [`gif.mjs`](gif.mjs) | Kareleri GIF'e çevirir |
| [`yazi.mjs`](yazi.mjs) | Piksel rakamlar ve ay adları |

## Ayarlar

- **Hemen çalıştırmak:** Actions sekmesi → Katkı madeni → Run workflow.
- **Saati değiştirmek:** `katki-madeni.yml` içindeki `cron: '23 3 * * *'` satırı. Önce dakika, sonra saat yazılır; saat UTC'dir, Türkiye saatinden 3 çıkarılır.
- **Durdurmak:** Actions sekmesi → Katkı madeni → sağ üstteki üç nokta → Disable workflow.
- **60 gün kuralı:** Bu depoya 60 gün hiç kayıt eklenmezse GitHub zamanlanmış işi kapatabilir. Aynı yerden yeniden açılır.

## Kendi bilgisayarında denemek

Node 20 ya da üstü yeter, kurulacak paket yok. Site deposu yan klasördeyse:

```sh
OYUN=../ahmetkasimtekfidan.github.io node maden/uret.mjs deneme.gif ornek.json
```

`ornek.json`, GitHub'ın takvim yanıtındaki `weeks` listesidir.
