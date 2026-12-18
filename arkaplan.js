// Sağ tık menüsü: sayfada seçilen şirket adı ya da vergi numarasıyla eklenti penceresini açar.
// Tek izin `contextMenus`. Sayfa içeriği okunmaz; yalnız kullanıcının seçip menüye bastığı metin gelir.
// Seçim hiçbir yere gönderilmez ve saklanmaz: eklentinin kendi penceresinin adres parçasında taşınır.
const MENU = 'duns-sorgula';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU, title: 'DUNS numarasını sorgula: "%s"', contexts: ['selection'] });
});

chrome.contextMenus.onClicked.addListener((bilgi) => {
  if (bilgi.menuItemId !== MENU) return;
  const secim = (bilgi.selectionText ?? '').trim().slice(0, 200);
  chrome.windows.create({
    url: `${chrome.runtime.getURL('popup.html')}#secim=${encodeURIComponent(secim)}`,
    type: 'popup', width: 392, height: 680,
  });
});

// Sorgu sayfası (manifest externally_connectable: yalnız duns.com.tr) "bu sekmeyi az önce sen mi açtın" diye sorar.
// shortcut: kodlar bellekte durur; arka plan betiği boşta kapanırsa onay verilmez ve kişi sitede düğmeye kendi basar. Sık yaşanırsa tarayıcının oturum deposuna taşınır (ek izin ister).
const bekleyen = new Map();
chrome.runtime.onMessage.addListener((m, gonderen, yanit) => {
  if (gonderen.id === chrome.runtime.id && m?.tur === 'acildi' && typeof m.kod === 'string') bekleyen.set(m.kod, Date.now());
  yanit({});
});
chrome.runtime.onMessageExternal.addListener((m, _gonderen, yanit) => {
  const zaman = bekleyen.get(m?.kod);
  bekleyen.delete(m?.kod);
  yanit({ tamam: m?.tur === 'dogrula' && zaman !== undefined && Date.now() - zaman < 120_000 });
});
