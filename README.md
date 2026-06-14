# Operasyon Otomasyonu Yerel Prototip

Next.js ve Tailwind CSS ile hazirlanmis Faz 1-10 operasyon otomasyonu prototipi.

## Tamamlanan Fazlar

- Faz 1 Operasyon MVP: operasyon masasi, islem acma, durum akisi, onay, teslimat, onboarding.
- Faz 2 Kurum paneli: kurum kullanicisi girisi, kurum bazli veri izolasyonu, dosya yukleme, sonuc/kapanis kayitlari.
- Faz 3 Akilli uyarilar: gecikme, onay, teslimat, adet farki, kapanis ve dosya dogrulama uyarilari.
- Faz 4 Finans ve stok: fatura/tahsilat kaydi, maliyet ve kar, stok giris-cikis, rezerv ve minimum stok uyarisi.
- Faz 5 Denetim ve kalite: islem gecmisi, operasyon kontrol listesi, kapanis kalite puani ve denetim izi.
- Faz 6 Iletisim otomasyonu: bildirim kuyrugu, gonderim/iptal durumu, hatirlatma kurallari ve kurum bildirimleri.
- Faz 7 Supabase veri katmani: PostgreSQL semasi, RLS politikalari, cift yonlu senkronizasyon ve senkron gecmisi.
- Faz 8 CRM ve satis hatti: kurum/musteri kartlari, yetkililer, gorusme gecmisi, takip gorevleri, firsat asamalari ve CRUD veri servisi.

- Faz 9 kurum planlama: kuruma ozel deneme takvimi, takvimden otomatik operasyon ve bagimsiz kitap siparis takibi.

## Faz 10: Kargo Entegrasyonu

Amac, siparis takip yetkilisinin farkli kargo firmalarina ait gonderileri
uygulamadan ayrilmadan takip edebilmesidir.

Gonderi kaydi, manuel hareket gecmisi, ortak kargo durumlari, siparis takip
ekrani, rol bazli veritabani politikalari ve sunucu tarafli firma adaptorleri
tamamlandi. Gercek servis sorgulari, ilgili kargo firmasinin kurumsal API erisim
bilgileri `.env.local` dosyasina eklendiginde etkinlesir.

Tamamlanan kapsam:

- Kitap siparisine kargo firmasi ve takip numarasi baglama.
- Kargo firmalari icin ortak entegrasyon katmani ve firma bazli adaptorler.
- API uzerinden gonderi durumu ve hareket gecmisini senkronize etme.
- Siparis takip yetkilisine tek ekranda kargo takip masasi sunma.
- Hazirlaniyor, kargoya verildi, transferde, dagitimda, teslim edildi ve sorunlu
  gonderi durumlarini ortak bir durum modeline cevirme.
- Geciken, teslim edilemeyen ve iade surecine giren gonderiler icin uyari olusturma.
- Manuel yenileme ve zamanlanmis arka plan senkronizasyonu.
- Son API sorgusu, hata bilgisi ve ham servis cevabini denetim amaciyla kaydetme.
- Kargo API anahtarlarini yalnizca sunucu tarafinda saklama.
- Siparis takip personeline takip yetkisi; entegrasyon ayarlarini sadece yoneticiye
  acma.

Planlanan veri yapisi:

- `shipping_providers`: kargo firmasi ve entegrasyon ayarlari.
- `shipments`: siparis, takip numarasi, firma, durum ve teslimat bilgileri.
- `shipment_events`: kargo hareket gecmisi.
- `shipment_sync_logs`: API senkronizasyon ve hata kayitlari.

Her firma icin kurumsal API hesabi, servis adresi, kimlik bilgileri ve test
ortami bilgileri gereklidir. Bu bilgiler olmadan sistem manuel kargo hareketi
ve ortak takip modeliyle calismaya devam eder.

Kargo API katmani `app/api/shipping/track` sunucu rotasinda calisir. API anahtarlari
tarayiciya gonderilmez. Desteklenen adaptor anahtarlari:

- `yurtici`
- `aras`
- `mng` (DHL eCommerce Turkiye gecisi nedeniyle sozlesmedeki servis bilgisi kullanilir)
- `surat`

Her firma icin `.env.example` dosyasindaki takip URL'si ve API anahtari veya
kullanici adi/sifre alanlari `.env.local` dosyasina eklenmelidir. Takip URL'sinde
gonderi numarasinin gelecegi bolum `{trackingNumber}` olarak yazilir. Kurumsal
servis dokumani farkli bir istek veya cevap semasi kullaniyorsa ilgili adaptor
firma dokumanina gore eslestirilir.

## Supabase Kurulumu

1. Supabase SQL Editor icinde `supabase/migrations/202606070001_phase7_core.sql` dosyasini calistir.
2. Ardindan `supabase/migrations/202606070002_crm.sql` dosyasini calistir.
3. `supabase/migrations/202606090003_phase8_crm_pipeline.sql` dosyasini calistir.
4. `supabase/migrations/202606120004_auth_seed_and_role_rls.sql` dosyasini calistir.
5. `supabase/migrations/202606120005_upload_delete_policy.sql` dosyasini calistir.
6. `supabase/migrations/202606120006_phase9_institution_planning.sql` dosyasini calistir.
7. `supabase/migrations/202606120007_phase10_shipping_tracking.sql` dosyasini calistir.
8. `supabase/migrations/202606130008_complete_phases_4_7.sql` dosyasini calistir.
9. Supabase Auth kullanicilarini asagidaki bulut e-postalariyla olustur.
10. Yonetim ekranindaki Faz 7 panelinden baglantiyi kontrol et.
11. `Local veriyi buluta aktar` ile mevcut prototip verisini Supabase'e tasi.

Supabase Auth e-posta eslemeleri:

Supabase Dashboard > Authentication > Users > Add user ekraninda `Auto Confirm User`
secenegi acik olarak olusturulmalidir.

| Yerel giris | Supabase Auth e-postasi | Sifre |
| --- | --- | --- |
| `admin@operasyon.local` | `admin@operasyon.com.tr` | `admin123` |
| `deneme@operasyon.local` | `deneme@operasyon.com.tr` | `deneme123` |
| `siparis@operasyon.local` | `siparis@operasyon.com.tr` | `siparis123` |
| `bilge@kurum.local` | `bilge@kurum.com.tr` | `bilge123` |
| `mavi@kurum.local` | `mavi@kurum.com.tr` | `mavi123` |

Migration sirasi zorunludur. CRM tablolari `institutions`, `profiles` ve ortak
`set_updated_at()` fonksiyonunu kullandigi icin once cekirdek migration calismalidir.

Ortam degiskenleri `.env.local` dosyasinda tutulur. Ornek degerler `.env.example` icindedir.

## Ana Akis

Sol menu sade tutuldu:

- Operasyon masasi
- Kurumlar
- Kargo takibi
- Yonetim

Rol bazli gorunum:

- Yonetici: Operasyon masasi, Kurumlar, Kargo takibi ve Yonetim.
- Siparis takip elemani: Operasyon masasi ve Kargo takibi.
- Deneme takip elemani: Operasyon masasi.
- Kurum kullanicisi: Yalnizca kendi kurum paneli.

Yeni operasyon acma, deneme takvimi ve kitap talebi islemleri ilgili ekranlarda
modal olarak acilir; ayri menu sayfalari kullanilmaz.

Operasyon masasi icinde tum gunluk isler sekmelerle takip edilir:

- Tum isler
- Onay
- Teslimat
- Dogrulama
- Uyarilar

## Demo Kullanicilar

| Kullanici | E-posta | Sifre | Yetki |
| --- | --- | --- | --- |
| Ayse Demir | `admin@operasyon.local` | `admin123` | Operasyon yoneticisi. Kurum ve kullanici ekleyemez. |
| Mert Kaya | `deneme@operasyon.local` | `deneme123` | Deneme takip elemani. Deneme ve sonuc islerini gorur. |
| Selin Arslan | `siparis@operasyon.local` | `siparis123` | Siparis takip elemani. Kayit, siparis ve teslimat islerini gorur. |
| Zeynep Yilmaz | `bilge@kurum.local` | `bilge123` | Sadece Bilge Koleji kurum paneli. |
| Cem Arman | `mavi@kurum.local` | `mavi123` | Sadece Mavi Akademi kurum paneli. |

## Yerel Veri

Uygulama backend olmadan calisir. Operasyonlar, sonuclar, dosyalar, kurumlar ve local kullanicilar tarayici `localStorage` icinde saklanir.

## Calistirma

```powershell
npm install
npm run dev
```

Sonra tarayicida `http://localhost:3000` adresini ac.
