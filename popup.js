import { FIRMA_TURLERI, ILLER, baglanti, dogrula, secimdenAlanlar, vknSaglamasi } from './alanlar.js';

const form = document.getElementById('form');
const al = (ad) => document.getElementById(ad);
const secenekEkle = (secim, degerler) => {
  for (const d of degerler) secim.append(new Option(d, d));
};
secenekEkle(al('il'), ILLER);
secenekEkle(al('firmaTuru'), FIRMA_TURLERI);

// Sağ tık menüsünden gelindiyse seçilen metin ilgili alana yazılır, odak ilk boş alana gider.
const secim = secimdenAlanlar(window.location.hash);
if (secim) {
  if (secim.vkn) al('vkn').value = secim.vkn;
  if (secim.unvan) al('unvan').value = secim.unvan;
  al(secim.vkn ? 'unvan' : 'vkn').focus();
}

al('vkn').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11);
  al('vkn-uyari').hidden = true;
  uyariGosterildi = '';
});

// Sağlama tutmayan numara bir kez uyarılır; aynı numarayla ikinci basışta devam edilir (denetim engel değil, yardım).
let uyariGosterildi = '';

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = { unvan: al('unvan').value, vkn: al('vkn').value, vergiDairesi: al('vergiDairesi').value, il: al('il').value, firmaTuru: al('firmaTuru').value, eposta: al('eposta').value, onay: al('onay').checked };
  const hatalar = dogrula(d);
  for (const ad of ['unvan', 'vkn', 'il', 'firmaTuru', 'eposta', 'onay']) {
    al(`${ad}-hata`).textContent = hatalar[ad] ?? '';
    al(ad).setAttribute('aria-invalid', hatalar[ad] ? 'true' : 'false');
  }
  const ilk = Object.keys(hatalar)[0];
  if (ilk) { al(ilk).focus(); return; }
  if (!vknSaglamasi(d.vkn) && uyariGosterildi !== d.vkn) {
    uyariGosterildi = d.vkn;
    al('vkn-uyari').hidden = false;
    al('vkn').focus();
    return;
  }
  // Tek kullanımlık kod arka plana bırakılır; site sorguyu kendiliğinden başlatmadan önce bu kodu eklentiye sorar.
  // Böylece başkasının hazırladığı bir bağlantı kimsenin adına sorgu başlatamaz. Mesaj ulaşmazsa form dolu açılır, kişi kendi basar.
  const kod = crypto.randomUUID();
  await chrome.runtime.sendMessage({ tur: 'acildi', kod }).catch(() => {});
  chrome.tabs.create({ url: baglanti(d, { kod, kimlik: chrome.runtime.id }) });
  window.close();
});
