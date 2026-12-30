/*
=====================================================================
 GRAND SO 2026 - TAB PIC OTOMATIS
=====================================================================
 Mengisi tab PIC: satu baris per ITEM (unik), total QTY SISTEM, total QTY
 FISIK, SELISIH, dan QTY FISIK tiap Tim.
 Daftar item = semua nama di tab QTY SISTEM (Inventory Summary yang diupload
 lewat aplikasi), ditambah nama di tab TIM 1 ... TIM 10 yang tidak ada di
 file itu (QTY SISTEM 0). Nama, CATEGORY, dan QTY SISTEM (Ending) mengikuti
 Inventory Summary; isian tab TIM dicocokkan lewat nama item.
 Sebelum ada tab QTY SISTEM, daftar dan QTY SISTEM diambil dari tab TIM.
 Yang ditulis angka biasa (tanpa rumus), diperbarui otomatis tiap 1 menit.
 QTY FISIK yang dipakai = HITUNG 2 di tab HITUNGAN 2 bila barisnya sudah
 dihitung ulang dan isinya bukan 0, selain itu QTY FISIK di tab TIM.

 CARA PASANG (sekali saja). File ini DITAMBAHKAN, Code.gs tidak diubah.
 ---------------------------------------------------------------------
  1. Buka Google Sheet GRAND SO 2026 > Ekstensi > Apps Script.
  2. Klik + di samping "File" > Skrip > beri nama PIC.
  3. Hapus isi bawaannya, TEMPEL seluruh isi file ini, lalu Simpan.
  4. Pilih fungsi  pasangPIC  di bagian atas editor, klik Jalankan,
     lalu izinkan akses. Tidak perlu Deploy ulang.

 Muat ulang Sheet: ada menu  PIC > Perbarui sekarang.
 Selesai SO: jalankan  hentikanPIC  supaya pembaruan otomatis berhenti.
 Kolom A - O di tab PIC ditimpa script. Catatan sendiri taruh di kolom Q dst.
*/

var PIC_TAB = 'PIC';
var PIC_TIM = 10;
var PIC_STOK = 'QTY SISTEM';
var PIC_ULANG = 'HITUNGAN 2';

function pasangPIC() {
  picHapusPemicu_();
  var buku = picBuku_();
  ScriptApp.newTrigger('perbaruiPICOtomatis').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('menuPIC').forSpreadsheet(buku).onOpen().create();
  var n = perbaruiPIC();
  picTab_(buku).setColumnWidth(1, 340);
  menuPIC();
  Logger.log('PIC terpasang: ' + n + ' item. Diperbarui otomatis tiap 1 menit.');
}

function hentikanPIC() {
  picHapusPemicu_();
  Logger.log('Pembaruan otomatis PIC dihentikan. Isi tab PIC tetap ada.');
}

function menuPIC() {
  try { SpreadsheetApp.getUi().createMenu('PIC').addItem('Perbarui sekarang', 'perbaruiPIC').addToUi(); } catch (e) { }
}

// Dipanggil tiap menit. Kalau jatah waktu harian Google sudah banyak terpakai, cukup tiap 5 menit.
function perbaruiPICOtomatis() {
  var prop = PropertiesService.getScriptProperties(), mulai = Date.now();
  var hari = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd');
  var lama = String(prop.getProperty('PIC_PAKAI') || '').split('|'), pakai = lama[0] === hari ? Number(lama[1]) || 0 : 0;
  if (pakai > 45 * 60000 && new Date().getMinutes() % 5 !== 0) return;
  perbaruiPIC();
  prop.setProperty('PIC_PAKAI', hari + '|' + (pakai + Date.now() - mulai));
}

function perbaruiPIC() {
  // terpisah dari kunci yang dipakai aplikasi, supaya input tidak tertahan
  var kunci = LockService.getDocumentLock() || LockService.getScriptLock();
  if (!kunci.tryLock(10000)) return -1;
  try {
    var buku = picBuku_(), baris = picHitung_(buku);
    picTulis_(buku, baris);
    return baris.length;
  } finally { kunci.releaseLock(); }
}

function picBuku_() { return typeof ss_ === 'function' ? ss_() : SpreadsheetApp.getActiveSpreadsheet(); }

function picTab_(buku) {
  var semua = buku.getSheets();
  for (var i = 0; i < semua.length; i++) if (picRapi_(semua[i].getName()) === PIC_TAB) return semua[i];
  return buku.insertSheet(PIC_TAB);
}

function picRapi_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toUpperCase(); }

function picKolom_(judul, pilihan) {
  for (var i = 0; i < judul.length; i++) if (pilihan.indexOf(judul[i]) >= 0) return i;
  return -1;
}

function picAngka_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var s = String(v == null ? '' : v).trim();
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?\d+$/.test(s) ? parseInt(s, 10) : null;
}

// Isi tab QTY SISTEM per nama item; null = belum pernah diupload
function picStok_(buku) {
  var semua = buku.getSheets(), sh = null;
  for (var i = 0; i < semua.length; i++) if (picRapi_(semua[i].getName()) === PIC_STOK) sh = semua[i];
  if (!sh || sh.getLastRow() < 2) return null;
  var data = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues(), peta = {}, ada = false;
  for (var r = 0; r < data.length; r++) {
    var nama = String(data[r][0]).replace(/\s+/g, ' ').trim();
    if (!nama) continue;
    var k = '~' + nama.toUpperCase(), x = peta[k] || (peta[k] = { item: nama, kat: '', qty: 0 });
    if (!x.kat) x.kat = String(data[r][1]).trim();
    x.qty += picAngka_(data[r][2]) || 0;
    ada = true;
  }
  return ada ? peta : null;
}

// hasil hitung ulang per Tim + BIN + ITEM + temuan + angka hitungan 1 yang diulang
function picUlang_(buku) {
  var semua = buku.getSheets(), sh = null, peta = {};
  for (var i = 0; i < semua.length; i++) if (picRapi_(semua[i].getName()) === PIC_ULANG) sh = semua[i];
  if (!sh || sh.getLastRow() < 2) return peta;
  var data = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
  for (var r = 0; r < data.length; r++) {
    var dua = picAngka_(data[r][6]);
    if (dua === null) continue;
    var k = picKunciUlang_(parseInt(String(data[r][0]).replace(/\D/g, ''), 10), data[r][1], data[r][2], data[r][8], picAngka_(data[r][5]));
    (peta[k] = peta[k] || []).push(dua);
  }
  return peta;
}
function picKunciUlang_(tim, bin, item, status, satu) {
  return tim + '|' + picRapi_(bin) + '|' + picRapi_(item) + '|' + (/TEMUAN/.test(picRapi_(status)) ? 'T' : '') + '|' + satu;
}

function picHitung_(buku) {
  var peta = {}, daftar = [], lembar = buku.getSheets(), stok = picStok_(buku), ulang = picUlang_(buku);
  for (var t = 1; t <= PIC_TIM; t++) {
    var sh = null;
    for (var s = 0; s < lembar.length; s++) if (picRapi_(lembar[s].getName()).replace(/ /g, '') === 'TIM' + t) { sh = lembar[s]; break; }
    if (!sh || sh.getLastRow() < 2) continue;
    var data = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    var judul = data[0].map(picRapi_);
    var kItem = picKolom_(judul, ['ITEM', 'SKU', 'NAMA ITEM']), kKat = picKolom_(judul, ['CATEGORY', 'KATEGORI']);
    var kSis = picKolom_(judul, ['QTY SISTEM', 'QTY SYSTEM', 'SISTEM']), kFisik = picKolom_(judul, ['QTY FISIK', 'FISIK']);
    var kBin = picKolom_(judul, ['BIN', 'LOKASI', 'LOC']), kStatus = picKolom_(judul, ['STATUS']);
    if (kItem < 0 || kFisik < 0) throw new Error('Tab "' + sh.getName() + '": kolom ITEM / QTY FISIK tidak ada di baris 1.');
    for (var r = 1; r < data.length; r++) {
      var nama = String(data[r][kItem]).replace(/\s+/g, ' ').trim();
      if (!nama) continue;
      var k = '~' + nama.toUpperCase(), x = peta[k];
      if (!x) { x = peta[k] = { item: nama, kat: '', sis: 0, fisik: [] }; daftar.push(x); }
      if (!x.kat && kKat >= 0) x.kat = String(data[r][kKat]).trim();
      x.sis += (kSis >= 0 && picAngka_(data[r][kSis])) || 0;
      var f = picAngka_(data[r][kFisik]);
      var q = ulang[picKunciUlang_(t, kBin >= 0 ? data[r][kBin] : '', nama, kStatus >= 0 ? data[r][kStatus] : '', f)];
      if (q && q.length) { var dua = q.shift(); if (dua || f === null) f = dua; }      // hitungan 2 = 0: tetap memakai hitungan 1
      if (f !== null) x.fisik[t - 1] = (x.fisik[t - 1] || 0) + f;
    }
  }
  // nama dari Inventory Summary: yang belum ada di tab TIM ditambahkan, yang sudah ada mengikuti nama dan CATEGORY-nya
  if (stok) Object.keys(stok).forEach(function (k) {
    var s = stok[k], x = peta[k];
    if (!x) { x = peta[k] = { item: s.item, kat: '', sis: 0, fisik: [] }; daftar.push(x); }
    x.item = s.item; x.kat = s.kat || x.kat;
  });
  daftar.sort(function (a, b) { var p = a.item.toUpperCase(), q = b.item.toUpperCase(); return p < q ? -1 : p > q ? 1 : 0; });
  return daftar.map(function (x) {
    var ada = false, total = 0, tim = [];
    for (var i = 0; i < PIC_TIM; i++) {
      if (x.fisik[i] === undefined) tim.push('');
      else { tim.push(x.fisik[i]); total += x.fisik[i]; ada = true; }
    }
    var s = stok && stok['~' + picRapi_(x.item)], sis = stok ? (s ? s.qty : 0) : x.sis;
    return [x.item, x.kat, sis, ada ? total : '', ada ? total - sis : ''].concat(tim);
  });
}

// Hanya menulis bila isinya memang berubah.
function picTulis_(buku, baris) {
  var sh = picTab_(buku), judul = ['ITEM', 'CATEGORY', 'QTY SISTEM TOTAL', 'QTY TOTAL', 'SELISIH'];
  for (var t = 1; t <= PIC_TIM; t++) judul.push('TIM ' + t);
  var lebar = judul.length, isi = [judul].concat(baris), tinggi = Math.max(isi.length, sh.getLastRow());
  while (isi.length < tinggi) isi.push(judul.map(function () { return ''; }));   // bersihkan sisa baris lama
  if (sh.getMaxRows() < tinggi) sh.insertRowsAfter(sh.getMaxRows(), tinggi - sh.getMaxRows());
  if (sh.getMaxColumns() < lebar) sh.insertColumnsAfter(sh.getMaxColumns(), lebar - sh.getMaxColumns());
  var area = sh.getRange(1, 1, tinggi, lebar), kini = area.getValues();
  var sama = kini.every(function (b, i) { return b.every(function (v, j) { return String(v) === String(isi[i][j]); }); });
  if (sama) return;
  sh.getRange(1, 1, tinggi, 2).setNumberFormat('@');
  area.setValues(isi);
  sh.getRange(1, 1, 1, lebar).setFontWeight('bold');
  sh.setFrozenRows(1);
  picFilter_(sh, baris.length + 1, lebar);
}

// Filter yang dipasang waktu barisnya masih sedikit diperpanjang, supaya baris baru ikut tersaring.
function picFilter_(sh, tinggi, lebar) {
  var f = sh.getFilter && sh.getFilter();
  if (!f || f.getRange().getLastRow() >= tinggi) return;
  var kolom = Math.max(lebar, f.getRange().getLastColumn());
  f.remove();
  sh.getRange(1, 1, tinggi, kolom).createFilter();
}

function picHapusPemicu_() {
  ScriptApp.getProjectTriggers().forEach(function (p) {
    if (/^(perbaruiPICOtomatis|menuPIC)$/.test(p.getHandlerFunction())) ScriptApp.deleteTrigger(p);
  });
}
