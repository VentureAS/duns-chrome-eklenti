// Eklentinin saf mantığı: alan listeleri, vergi numarası denetimi ve sorgu sayfasının adresi.
// Eklenti hiçbir sunucuya istek atmaz, veri saklamaz. Sorgu duns.com.tr'de başlar (güvenlik doğrulaması orada).
// Sitedeki karşılığı: apps/duns-app/src/lib/sorgu.ts eklentidenAlanlar. İl ve firma türü listeleri siteyle aynıdır
// (apps/duns-app/test/sorgu/eklenti.test.ts ikisini karşılaştırır).
export const SORGU_ADRESI = 'https://duns.com.tr/duns-numarasi-sorgulama';
export const FIRMA_TURLERI = ['Limited Şirketi', 'Anonim Şirketi', 'Şahıs', 'Diğer'];
export const ILLER = ["Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"];

/** 10 haneli vergi kimlik numarasının son hanesi (sağlama) doğru mu. */
export function vknSaglamasi(vkn) {
  if (!/^\d{10}$/.test(vkn)) return false;
  let toplam = 0;
  for (let i = 0; i < 9; i++) {
    const ara = (Number(vkn[i]) + 9 - i) % 10;
    const deger = (ara * 2 ** (9 - i)) % 9;
    toplam += ara !== 0 && deger === 0 ? 9 : deger;
  }
  return (10 - (toplam % 10)) % 10 === Number(vkn[9]);
}

/**
 * Sayfada seçilen metinden alan: boşluk, nokta ve tire atılınca 10 ya da 11 hane kalıyorsa vergi numarası,
 * değilse unvan. Bozuk kodlanmış ya da boş seçimde null.
 */
export function secimdenAlanlar(hash) {
  if (!hash.startsWith('#secim=')) return null;
  let metin;
  try { metin = decodeURIComponent(hash.slice(7)); } catch { return null; }
  metin = metin.replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!metin) return null;
  const rakam = metin.replace(/[\s.-]/g, '');
  return /^\d{10,11}$/.test(rakam) ? { vkn: rakam } : { unvan: metin };
}

/** Alan hataları; boş nesne = gönderilebilir. `vknUyari` engellemez, yalnız kontrol etmesini ister. */
export function dogrula(d) {
  const h = {};
  if (!d.unvan.trim()) h.unvan = 'Zorunlu';
  if (!d.vkn) h.vkn = 'Zorunlu';
  else if (d.vkn.length === 11) h.vkn = 'Vergi kimlik numarası 10 hanedir, 11 hane girdiniz.';
  else if (d.vkn.length !== 10) h.vkn = 'Vergi kimlik numarası 10 hane olmalıdır.';
  if (!ILLER.includes(d.il)) h.il = 'Zorunlu';
  if (!FIRMA_TURLERI.includes(d.firmaTuru)) h.firmaTuru = 'Zorunlu';
  // Kaba biçim denetimi; asıl denetim sitedeki formda yapılır.
  if (!d.onay) h.onay = 'Devam etmek için bu kutuyu işaretleyin.';
  if (!d.eposta.trim()) h.eposta = 'Zorunlu';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.eposta.trim())) h.eposta = 'Geçerli bir e-posta adresi yazın.';
  return h;
}

/**
 * Sorgu sayfasının adresi. Alanlar `#eklenti=` parçasında base64url JSON olarak taşınır: parça sunucuya gönderilmez,
 * erişim kayıtlarına düşmez. Sorgu dizgisinde yalnız kişisel veri içermeyen kaynak etiketi vardır.
 */
export function baglanti(d, el = {}) {
  // `onay` + `kod` + `kimlik`: site, sorguyu kendiliğinden başlatmadan önce `kod`u bu eklentiye sorar (arkaplan.js).
  const json = JSON.stringify({ unvan: d.unvan.trim(), vkn: d.vkn, vergiDairesi: d.vergiDairesi.trim(), il: d.il, firmaTuru: d.firmaTuru, eposta: d.eposta.trim(), onay: d.onay === true, ...el });
  const bayt = new TextEncoder().encode(json);
  let ikili = '';
  for (const b of bayt) ikili += String.fromCharCode(b);
  const b64 = btoa(ikili).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${SORGU_ADRESI}?utm_source=chrome_eklenti&utm_medium=eklenti#eklenti=${b64}`;
}
