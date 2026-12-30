/*
=====================================================================
 GRAND SO DC 2026 - PENGHUBUNG APLIKASI <-> GOOGLE SHEETS (Apps Script)
 Versi 1.7.0
=====================================================================

 FUNGSI
 ------
 Script ini membuat "Web App" kecil di atas Google Sheet GRAND SO 2026
 (tab TIM 1 ... TIM 10) supaya aplikasi index.html bisa:
   1. TARIK dataset sebuah TIM dari sheet  (BIN, ITEM, CATEGORY, QTY SISTEM)
   2. KIRIM hasil hitung ke sheet          (QTY FISIK, SELISIH, STATUS)
   3. KIRIM Item Temuan                    (ditambahkan sebagai baris baru,
                                            STATUS = BARANG TEMUAN)
   4. Lihat progres semua TIM, dan daftar nama petugas per TIM.
   5. TAMBAH / UBAH / HAPUS baris daftar (BIN, ITEM, CATEGORY).
   6. UPLOAD dataset dari Excel ke tab TIM, dan HAPUS dataset.
   7. Simpan MASTER ITEM (ganti nama / kategori), PEMBAGIAN blok per TIM,
      dan QTY SISTEM per item (dari file Inventory Summary).

 TAB PETUGAS (baris 1 = judul)
 -----------------------------
   NAMA PETUGAS | TIM            contoh:  A1 | TIM 1
 Nama tanpa TIM muncul di semua Tim.

 FORMAT TAB (baris 1 = judul kolom, urutan kolom boleh berbeda)
 ------------------------------------------------------------------
   BIN | ITEM | CATEGORY | QTY SISTEM | QTY FISIK | SELISIH | STATUS
 Script menambah 3 kolom bantu di sebelah kanan (otomatis):
   NAMA (siapa yang mengisi) | WAKTU | ID APP (penanda item temuan)

 CARA PASANG (sekali saja)
 -------------------------
  1. Buka Google Sheet GRAND SO 2026.
  2. Menu  Ekstensi (Extensions) > Apps Script.
  3. Hapus semua isi Code.gs, lalu TEMPEL seluruh isi file ini.
  4. Ganti  CFG.TOKEN  di bawah dengan kode rahasia buatan Anda sendiri
     (bebas, mis. 16+ huruf/angka). Script menolak jalan kalau belum diganti.
  5. Klik Simpan (ikon disket).
  6. Pilih fungsi  setup  di bagian atas editor, klik Jalankan (Run).
     Setujui izin akses (Google akan menampilkan peringatan "belum
     diverifikasi": pilih Lanjutan > Buka ... (tidak aman) - ini script
     milik Anda sendiri). setup membuat tab TIM 1-10 yang belum ada,
     kolom bantu, tab PETUGAS dan tab LOG_APP.
  7. Klik  Deploy (Terapkan) > Deployment baru > ikon roda gigi >
     Aplikasi web (Web app):
        Execute as (Jalankan sebagai) : Me (Saya)
        Who has access (Akses)        : Anyone (Siapa saja)
     Klik Deploy. SALIN "URL aplikasi web" (berakhiran /exec).
  8. Simpan 2 hal ini untuk dimasukkan ke aplikasi nanti:
        - URL web app (/exec)
        - TOKEN yang Anda buat di langkah 4
  9. Setiap kali isi script diubah: Deploy > Kelola deployment > ikon pensil
     > Versi: Versi baru > Deploy. (URL tetap sama.)

 Tes cepat: buka  URL_ANDA/exec?action=ping  di browser. Hasil yang benar:
   {"ok":true,"app":"GRAND SO DC 2026","version":"1.7.0","configured":true,...}

 MEMPERBARUI DARI VERSI LAMA
 ---------------------------
 Tempel ulang seluruh isi file ini ke Code.gs, isi lagi CFG.TOKEN, simpan, lalu
 Deploy > Kelola deployment > ikon pensil > Versi: Versi baru > Deploy.
 URL web app tidak berubah. Versi 1.1.0 menambah: hapus item temuan dari aplikasi.
 Versi 1.2.0 menambah: tambah, ubah, dan hapus baris daftar dari aplikasi.
 Versi 1.3.0 menambah: nama petugas per TIM, upload dan hapus dataset.
 Versi 1.4.0 menambah: Master Item, pembagian blok per TIM, upload QTY SISTEM.
 Versi 1.6.0 menambah: submit & kunci hitungan, lembar HITUNGAN 2, koreksi admin.
 Versi 1.7.0 menambah: password tiap Tim (tab PASS TIM) dan kunci input per rak
 (tab KUNCI RAK).

 TAB PASS TIM (baris 1 = judul)
 ------------------------------
   TIM | PASS            contoh:  TIM 1 | rahasia-tim-satu
 Dipakai masuk akun Stock Opname. Huruf besar / kecil dianggap sama. Tim tanpa
 password tidak bisa dibuka. Mengganti password mengeluarkan perangkat yang
 masih memakai password lama. Script hanya membaca tab ini.

 KEAMANAN
 --------
 - Web app terbuka untuk "Anyone", jadi satu-satunya penjaga adalah TOKEN.
   Jangan bagikan URL + TOKEN ke orang di luar tim SO. Kalau bocor: ganti
   CFG.TOKEN lalu deploy versi baru.
 - Script berjalan atas nama pemilik sheet dan hanya menulis ke tab TIM 1-10,
   PETUGAS, LOG_APP, MASTER ITEM, PEMBAGIAN, QTY SISTEM, dan salinan ARSIP.
   Tab lain tidak disentuh.
 - Sebelum dataset diganti atau dihapus, isi tab disalin ke tab tersembunyi
   "ARSIP TIM n ..." (3 salinan terakhir per TIM). Untuk melihatnya: menu
   Lihat > Sheet tersembunyi.

 KONTRAK API (untuk penyambungan di aplikasi HTML)
 -------------------------------------------------
 Semua jawaban berupa JSON:  {"ok":true,...}  atau  {"ok":false,"error":"..."}
 Semua aksi (bukan hanya submit) boleh dikirim lewat POST dengan "token" di dalam
 isi JSON, jadi token tidak muncul di alamat (URL). Aplikasi memakai cara ini.

 GET  URL?action=ping
        -> {ok, app, version, configured, tokenOk}      (tanpa token juga boleh;
           tambahkan &token=... untuk mengecek token)
 GET  URL?action=dataset&tim=3&token=...
        -> {ok, tim, count, rows:[{r,bin,item,cat,sis,fisik,status,temuan,
                                   nama,ts,id}]}
           r = nomor baris di sheet (dikirim balik saat submit)
 GET  URL?action=status&token=...
        -> {ok, tims:[{tim,exists,rows,filled,left,temuan,temuanQty,names}]}
 GET  URL?action=petugas&token=...
        -> {ok, petugas:["Nama 1",...], daftar:[{nama,tim}]}   (tim 0 = semua Tim)
 POST URL      {"token":"...","action":"petugas_tambah","tim":6,"nama":"Sari"}
 POST URL      {"token":"...","action":"import","tim":3,"mode":"ganti"|"tambah",
                "rows":[["A1.1","KAOS A","KIDS",12], ...]}
        -> {ok, tim, ditulis, dilewati, arsip, ver}
           Kiriman susulan: mode "tambah" + "lanjutan":true + "ver" dari jawaban
           pertama ("ganda":true bila bagian dari mode ganti).
 POST URL      {"token":"...","action":"kosongkan","tim":3}
        -> {ok, tim, dihapus, arsip, ver}

 POST URL      {"token":"...","action":"master"}
        -> {ok, item:[["NAMA LAMA","NAMA BARU","CATEGORY BARU"],...], bagi:{"1":"BLOK A (BIN ATAS), LP1",...}}
 POST URL      {"token":"...","action":"master_simpan","item":[[lama,baru,cat],...],"bagi":{...}}
           "item" digabungkan ke isi tab MASTER ITEM; "bagi" menggantikan isi tab PEMBAGIAN.
 POST URL      {"token":"...","action":"stok"}  -> {ok, rows:[[item,cat,qty],...], file, waktu}
 POST URL      {"token":"...","action":"stok_simpan","file":"...","rows":[[item,cat,qty],...]}
           Isi tab QTY SISTEM diganti seluruhnya.

 VERSI DATASET: setelah dataset sebuah TIM diganti/dihapus, "submit" dan
 "baris" wajib membawa "ver" yang sama dengan jawaban "dataset". Perangkat
 yang masih memegang dataset lama ditolak (DATASET_DIGANTI).
 POST URL      (body = teks JSON)
        {"token":"...","action":"submit","tim":3,"nama":"Sari",
         "rows":[{"r":2,"bin":"A1.1","item":"KAOS A","fisik":120,
                  "status":"EXISTING","ts":"2026-12-30T09:15:00"}],
         "temuan":[{"id":"k3x9a1","bin":"A1.9","item":"KAOS X",
                    "cat":"KIDS","fisik":4,"ts":"2026-12-30T09:20:00"}],
         "hapus":["k9z1"]}
        -> {ok, tim, updated, cleared, temuanUpdated, appended, deleted, missing[],
            invalid[], conflictCount, conflicts[], at}
   Aturan submit:
   - Baris dicocokkan lewat "r" (kalau BIN+ITEM di baris itu masih sama),
     jika tidak cocok dicari lewat BIN+ITEM. Tidak ketemu -> masuk "missing".
   - fisik kosong/null DIABAIKAN (tidak menghapus hitungan orang lain).
     Untuk menghapus sengaja: kirim {"fisik":null,"clear":true}.
   - Item temuan di-"upsert" berdasarkan "id": id baru = baris baru di bagian
     bawah tab; id yang sudah ada = diperbarui (tidak dobel).
   - "hapus" = daftar id item temuan yang dihapus di aplikasi. Barisnya ikut
     dihapus dari tab (hanya baris BARANG TEMUAN dengan ID APP itu).
   - Terakhir menulis yang menang. Bila nilai lama berbeda, dicatat di
     "conflicts" (maks 30) supaya aplikasi bisa memberi tahu petugas.

 POST URL      {"token":"...","action":"baris","tim":3,"nama":"Sari","op":"tambah",
                "baru":{"bin":"A1.1","item":"KAOS A","cat":"KIDS"}}
               {"op":"ubah",  "r":5,"bin":"A1.1","item":"KAOS A","baru":{...}}
               {"op":"hapus", "r":5,"bin":"A1.1","item":"KAOS A"}
        -> {ok, tim, op, r}
   "r" + "bin" + "item" menunjuk baris LAMA. Setiap perubahan dicatat di
   LOG_APP kolom PERUBAHAN BARIS (isi baris yang dihapus ikut dicatat).

 RIWAYAT PERUBAHAN ANGKA
 -----------------------
   Setiap QTY yang diganti (angka lama tidak kosong dan berbeda) ditambahkan ke
   tab LOG_UBAH: hitungan 1, item temuan, hitungan 2, dan koreksi admin.

 OPER BIN DAN HITUNGAN 2 PER ITEM
 --------------------------------
   action "oper_bin" memindahkan semua baris BIN terpilih (beserta angkanya)
   dari satu tab TIM ke tab TIM lain; dicatat di tab OPER BIN.
   action "atur_item2" menunjuk Tim penghitung ulang per baris HITUNGAN 2
   (kolom DIHITUNG OLEH; kosong = belum dibagikan, tidak tampil di Tim mana pun).

 CATATAN UNTUK APLIKASI HTML (CORS)
 ----------------------------------
 Apps Script tidak menjawab preflight CORS. Kirim POST dengan
   fetch(URL, {method:"POST", body: JSON.stringify(data)})
 TANPA header Content-Type: application/json (biarkan default text/plain).
 Jawaban tetap bisa dibaca dari file:// maupun dari alamat web.
=====================================================================
*/

var VERSION = '2.0';
var DEFAULT_TOKEN = 'GANTI-DENGAN-KODE-RAHASIA-ANDA';

var CFG = {
  TOKEN: DEFAULT_TOKEN,          // <<< WAJIB DIGANTI
  SPREADSHEET_ID: '',            // kosong = sheet tempat script ini ditempel.
                                 // Isi ID (teks antara /d/ dan /edit di URL sheet) bila perlu.
  TIM_MAX: 10,                   // TIM 1 - TIM 10
  TAB_PREFIX: 'TIM ',            // nama tab: "TIM 1", "TIM 2", ...
  HEADER_ROW: 1,                 // baris judul kolom
  STATUS_EXISTING: 'EXISTING',
  STATUS_TEMUAN: 'BARANG TEMUAN',
  STATUS_NOMOKA: 'NO MOKA',       // item dataset yang tidak ada di daftar MOKA (tab QTY SISTEM)
  PETUGAS_SHEET: 'PETUGAS',      // opsional: kolom A nama petugas, kolom B timnya (mis. TIM 1)
  ARCHIVE_PREFIX: 'ARSIP ',      // salinan tab TIM sebelum dataset diganti / dihapus dari aplikasi
  ARCHIVE_KEEP: 3,               // jumlah salinan yang disimpan per TIM
  LOG_SHEET: 'LOG_APP',          // catatan setiap kiriman dari aplikasi ('' = tidak dicatat)
  MASTER_SHEET: 'MASTER ITEM',   // ganti nama / kategori yang diterapkan otomatis saat upload dataset
  BAGI_SHEET: 'PEMBAGIAN',       // blok yang dipegang tiap TIM
  STOK_SHEET: 'QTY SISTEM',      // QTY SISTEM per item (Ending dari Inventory Summary)
  KUNCI_SHEET: 'KUNCI HITUNG',   // status submit & kunci, Tim penghitung ulang, PIC hitungan 2
  H2_SHEET: 'HITUNGAN 2',        // baris selisih yang dihitung ulang; hitungan 1 tetap di tab TIM
  KOREKSI_SHEET: 'KOREKSI',      // catatan perubahan admin sesudah dikunci
  OPER_SHEET: 'OPER BIN',        // riwayat BIN yang dipindahkan antar Tim
  UBAH_SHEET: 'LOG_UBAH',        // setiap angka yang diganti: lama, baru, jam, nama ('' = tidak dicatat)
  PASS_SHEET: 'PASS TIM',        // password tiap TIM (kolom A TIM, kolom B password), hanya dibaca
  RAK_SHEET: 'KUNCI RAK',        // rak yang dikunci (TIM, rak mis. E1, oleh, waktu)
  RAK2_SHEET: 'KUNCI RAK HITUNGAN 2', // sama, untuk rak hitungan 2 (TIM = pemilik datanya)
  KET_SHEET: 'KETERANGAN ITEM',  // keterangan bebas per item yang diketik admin di Rekap per item
  BAGI2_SHEET: 'INGATAN HITUNGAN 2', // Tim penghitung dari baris yang sedang keluar dari HITUNGAN 2, dipakai lagi bila barisnya masuk kembali
  P2_SHEET: 'BUKA HITUNGAN 2',   // Hitungan 2 sudah dibuka kuncinya oleh admin atau belum
  MAX_ROWS_PER_REQUEST: 3000
};

// nama judul kolom yang dikenali (huruf besar; urutan kolom bebas)
var HEADERS = {
  BIN:    ['BIN', 'LOKASI', 'LOC'],
  ITEM:   ['ITEM', 'SKU', 'NAMA ITEM'],
  CAT:    ['CATEGORY', 'KATEGORI'],
  SIS:    ['QTY SISTEM', 'QTY SYSTEM', 'SISTEM'],
  FISIK:  ['QTY FISIK', 'FISIK'],
  SEL:    ['SELISIH'],
  STATUS: ['STATUS'],
  NAMA:   ['NAMA', 'PETUGAS', 'DIISI OLEH'],
  WAKTU:  ['WAKTU', 'TIMESTAMP', 'DIISI PADA'],
  ID:     ['ID APP']
};
var LABEL = { BIN: 'BIN', ITEM: 'ITEM', FISIK: 'QTY FISIK' };
var NEW_TAB_HEAD = ['BIN', 'ITEM', 'CATEGORY', 'QTY SISTEM', 'QTY FISIK', 'SELISIH', 'STATUS', 'NAMA', 'WAKTU', 'ID APP'];

/* ===================================================================
   PINTU MASUK WEB APP
   =================================================================== */
function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var act = String(p.action || 'ping').toLowerCase();
    if (/^(submit|baris|import|kosongkan|petugas_tambah|master_simpan|stok_simpan|kunci|buka_kunci|pasangan|hitung2_simpan|hitung2_kunci|koreksi2|masuk_tim|kunci_rak|buka_rak|part2_atur|kunci_rak2|buka_rak2)$/.test(act)) throw new Error('Aksi ' + act + ' harus lewat POST.');
    return json_(handle_(act, p));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    var raw = e && e.postData ? e.postData.contents : '';
    var p;
    try { p = JSON.parse(raw || '{}'); } catch (x) { throw new Error('Isi kiriman bukan JSON yang valid.'); }
    return json_(handle_(String(p.action || '').toLowerCase(), p));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function handle_(act, p) {
  if (act === 'ping') {
    var configured = !!CFG.TOKEN && CFG.TOKEN !== DEFAULT_TOKEN;
    return { ok: true, app: 'GRAND SO DC 2026', version: VERSION, configured: configured,
             tokenOk: configured && String(p.token || '') === CFG.TOKEN };
  }
  checkToken_(p.token);
  // sesi Tim dari penghubung Vercel: password di tab PASS TIM masih sama?
  if (p.timSesi) {
    var ts = parseTim_(p.timSesi), pw = passTim_(ts);
    if (!pw || capPass_(ts, pw) !== String(p.cap || '')) return { ok: false, masukTim: ts, error: 'Password TIM ' + ts + ' sudah diganti. Masuk lagi.' };
  }
  if (act === 'masuk_tim') return actionMasukTim_(p);
  if (act === 'kunci_rak') return withLock_(function () { tandaiH2_(); return actionKunciRak_(p); });
  if (act === 'buka_rak') return withLock_(function () { tandaiH2_(); return actionBukaRak_(p); });
  if (act === 'part2_status') return actionPart2Status_();
  if (act === 'part2_atur') return withLock_(function () { return actionPart2Atur_(p); });
  if (act === 'kunci_rak2') return withLock_(function () { return actionKunciRak2_(p); });
  if (act === 'buka_rak2') return withLock_(function () { return actionBukaRak2_(p); });
  if (act === 'dataset') return actionDataset_(p);
  if (act === 'status') return actionStatus_();
  if (act === 'petugas') return actionPetugas_();
  if (act === 'petugas_tambah') return withLock_(function () { return actionPetugasTambah_(p); });
  if (act === 'import') return withLock_(function () { tandaiH2_(); return actionImport_(p); });
  if (act === 'kosongkan') return withLock_(function () { tandaiH2_(); return actionKosongkan_(p); });
  if (act === 'submit') return withLock_(function () { if (p.admin === true || (p.temuan || []).length || (p.hapus || []).length) tandaiH2_(); return actionSubmit_(p); });
  if (act === 'baris') return withLock_(function () { tandaiH2_(); return actionBaris_(p); });
  if (act === 'kunci') return withLock_(function () { tandaiH2_(); return actionKunci_(p); });
  if (act === 'buka_kunci') return withLock_(function () { tandaiH2_(); return actionBukaKunci_(p); });
  if (act === 'pasangan') return withLock_(function () { return actionPasangan_(p); });
  if (act === 'hitung2') return actionHitung2_(p);
  if (act === 'hitung2_status') return actionHitung2Status_(p);
  if (act === 'hitung2_simpan') return withLock_(function () { return actionHitung2Simpan_(p); });
  if (act === 'hitung2_kunci') return withLock_(function () { return actionHitung2Kunci_(p); });
  if (act === 'hitung2_rinci') return actionHitung2Rinci_(p);
  if (act === 'riwayat_hapus') return actionRiwayatHapus_();
  if (act === 'riwayat_ubah') return actionRiwayatUbah_();
  if (act === 'oper_bin') return withLock_(function () { tandaiH2_(); return actionOperBin_(p); });
  if (act === 'oper_riwayat') return actionOperRiwayat_();
  if (act === 'atur_item2') return withLock_(function () { return actionAturItem2_(p); });
  if (act === 'koreksi2') return withLock_(function () { return actionKoreksi2_(p); });
  if (act === 'master') return actionMaster_();
  if (act === 'master_simpan') return withLock_(function () { return actionMasterSimpan_(p); });
  if (act === 'stok') { var stok = actionStok_(); stok.ket = bacaKet_().map(function (b) { return [b[0], b[1]]; }); return stok; }
  if (act === 'ket_simpan') return withLock_(function () { return actionKetSimpan_(p); });
  if (act === 'stok_simpan') return withLock_(function () { tandaiH2_(); return actionStokSimpan_(p); });
  throw new Error('Aksi tidak dikenal: "' + act + '". Pilihan: ping, dataset, status, petugas, petugas_tambah, submit, baris, import, kosongkan, master, master_simpan, stok, stok_simpan, ket_simpan, kunci, buka_kunci, pasangan, hitung2, hitung2_status, hitung2_kunci, hitung2_rinci, koreksi2, hitung2_simpan, masuk_tim, kunci_rak, buka_rak, riwayat_hapus, riwayat_ubah, oper_bin, oper_riwayat, atur_item2.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function checkToken_(t) {
  if (!CFG.TOKEN || CFG.TOKEN === DEFAULT_TOKEN) throw new Error('TOKEN di script belum diganti. Ubah CFG.TOKEN lalu deploy versi baru.');
  if (String(t || '') !== CFG.TOKEN) throw new Error('Token salah.');
}

function withLock_(fn, tunggu) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(tunggu || 30000)) throw new Error('Server sedang sibuk, coba lagi sebentar lagi.');
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

/* ===================================================================
   AKSI: DATASET  (tarik data satu TIM)
   =================================================================== */
function actionDataset_(p) {
  var tim = parseTim_(p.tim), t = muatBlok_(openTab_(tim, false));
  var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true), cat = readCol_(t, 'CAT', true);
  var sis = readCol_(t, 'SIS', false), fis = readCol_(t, 'FISIK', false), sta = readCol_(t, 'STATUS', true);
  var nam = readCol_(t, 'NAMA', true), wak = readCol_(t, 'WAKTU', true), idc = readCol_(t, 'ID', true);
  var rows = [], ulang = {};
  bacaH2_().forEach(function (x) {
    if (x.tim !== tim || x.h2 === null) return;
    var k = kunciH2_(x.bin, x.item, x.temuan) + '|' + x.h1; (ulang[k] = ulang[k] || []).push(x.h2);
  });
  for (var i = 0; i < t.n; i++) {
    var b = clean_(bin[i]), it = clean_(item[i]);
    if (!b && !it) continue;
    var st = /TEMUAN/i.test(String(sta[i])) ? CFG.STATUS_TEMUAN : /NO ?MOKA/i.test(String(sta[i])) ? CFG.STATUS_NOMOKA : CFG.STATUS_EXISTING;
    var f = toInt_(fis[i]);
    rows.push({
      r: t.first + i, bin: b, item: it, cat: clean_(cat[i]),
      sis: toInt_(sis[i]) || 0, fisik: f === null ? null : f,
      status: st, temuan: st === CFG.STATUS_TEMUAN,
      nama: clean_(nam[i]), ts: clean_(wak[i]).replace(' ', 'T'), id: clean_(idc[i])
    });
    var q = ulang[kunciH2_(b, it, st === CFG.STATUS_TEMUAN) + '|' + f];
    if (q && q.length) rows[rows.length - 1].h2 = q.shift();
  }
  return { ok: true, tim: tim, count: rows.length, rows: rows, ver: datasetVer_(tim), kunci: ringkasKunci_(bacaKunci_()[tim]), rak: bacaRak_()[tim] || {},
           dioper: dioperDari_(tim, rows.map(function (x) { return x.bin; })) };
}

/* ===================================================================
   AKSI: STATUS  (progres semua TIM)
   =================================================================== */
function actionStatus_() {
  var out = [];
  for (var tim = 1; tim <= CFG.TIM_MAX; tim++) {
    if (!findTab_(tim)) { out.push({ tim: tim, exists: false }); continue; }
    try {
      var t = openTab_(tim, false);
      var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true), fis = readCol_(t, 'FISIK', false);
      var sta = readCol_(t, 'STATUS', true), nam = readCol_(t, 'NAMA', true);
      var o = { tim: tim, exists: true, rows: 0, filled: 0, left: 0, temuan: 0, temuanQty: 0, names: [] }, seen = {};
      for (var i = 0; i < t.n; i++) {
        if (!clean_(bin[i]) && !clean_(item[i])) continue;
        var f = toInt_(fis[i]), isT = /TEMUAN/i.test(String(sta[i]));
        if (isT) { o.temuan++; o.temuanQty += f || 0; } else { o.rows++; if (f !== null) o.filled++; }
        var nm = clean_(nam[i]); if (nm && f !== null && !seen[nm]) { seen[nm] = true; o.names.push(nm); }
      }
      o.left = o.rows - o.filled;
      out.push(o);
    } catch (err) {
      out.push({ tim: tim, exists: true, error: String(err.message || err) });
    }
  }
  return { ok: true, tims: out };
}

/* ===================================================================
   AKSI: PETUGAS  (daftar nama dari tab PETUGAS)
   =================================================================== */
function actionPetugas_() {
  var sh = CFG.PETUGAS_SHEET ? ss_().getSheetByName(CFG.PETUGAS_SHEET) : null;
  if (!sh || sh.getLastRow() < 2) return { ok: true, petugas: [], daftar: [] };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues(), out = [], daftar = [], seen = {}, pair = {};
  for (var i = 0; i < v.length; i++) {
    var n = clean_(v[i][0]); if (!n) continue;
    var t = parseInt(clean_(v[i][1]).replace(/\D/g, ''), 10);
    if (!(t >= 1 && t <= CFG.TIM_MAX)) t = 0;               // 0 = belum ditentukan, muncul di semua TIM
    var k = n.toUpperCase();
    if (!seen[k]) { seen[k] = true; out.push(n); }
    if (!pair[k + '|' + t]) { pair[k + '|' + t] = true; daftar.push({ nama: n, tim: t }); }
  }
  return { ok: true, petugas: out, daftar: daftar };
}

// tambah nama ke tab PETUGAS dari layar awal aplikasi
function actionPetugasTambah_(p) {
  var tim = parseTim_(p.tim), nama = clean_(p.nama).slice(0, 40);
  if (!nama || /^[=+\-@]/.test(nama)) throw new Error('Nama tidak valid.');
  var book = ss_(), sh = book.getSheetByName(CFG.PETUGAS_SHEET);
  if (!sh) { sh = book.insertSheet(CFG.PETUGAS_SHEET); sh.setFrozenRows(1); }
  if (!clean_(sh.getRange(1, 1).getDisplayValue())) sh.getRange(1, 1).setValue('NAMA PETUGAS').setFontWeight('bold');
  if (!clean_(sh.getRange(1, 2).getDisplayValue())) sh.getRange(1, 2).setValue('TIM').setFontWeight('bold');
  var ada = actionPetugas_().daftar.some(function (d) { return d.tim === tim && d.nama.toUpperCase() === nama.toUpperCase(); });
  if (!ada) sh.getRange(sh.getLastRow() + 1, 1, 1, 2).setNumberFormat('@').setValues([[nama, 'TIM ' + tim]]);
  return actionPetugas_();
}

/* ===================================================================
   AKSI: SUBMIT  (tulis hasil hitung + item temuan ke sheet)
   =================================================================== */
function actionSubmit_(p) {
  var tim = parseTim_(p.tim), nama = clean_(p.nama);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  var rows = Array.isArray(p.rows) ? p.rows : [], tem = Array.isArray(p.temuan) ? p.temuan : [];
  if (rows.length + tem.length > CFG.MAX_ROWS_PER_REQUEST) throw new Error('Terlalu banyak baris dalam satu kiriman (maks ' + CFG.MAX_ROWS_PER_REQUEST + ').');
  // halaman atau file lama (termasuk yang menulis langsung tanpa Vercel) bisa mengirim kembali temuan yang sudah dihapus
  if (tem.length && !(Number(p.app) >= 2)) throw new Error('Halaman ini masih versi lama. Muat ulang (refresh) halaman, lalu kirim lagi.');

  cekVer_(tim, p);
  var koreksi = cekKunci_(tim, p), catat = [], terhapus = [];      // terhapus: rincian untuk menu Riwayat
  var t = muatBlok_(openTab_(tim, true), true), C = t.col, n = t.n, now = nowStr_();
  var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true), cat = readCol_(t, 'CAT', true);
  var fis = readCells_(t, 'FISIK'), sta = C.STATUS ? readCells_(t, 'STATUS') : null, sel = C.SEL ? readCells_(t, 'SEL') : null;
  var nam = readCells_(t, 'NAMA'), wak = readCells_(t, 'WAKTU'), idc = readCol_(t, 'ID', true);

  var keyMap = {}, idMap = {}, lastData = -1, i;
  for (i = 0; i < n; i++) {
    var b = norm_(bin[i]), it = norm_(item[i]);
    if (b || it) { lastData = i; var kk = b + '|' + it; (keyMap[kk] = keyMap[kk] || []).push(i); }
    var id0 = clean_(idc[i]); if (id0) idMap[id0] = i;
  }

  var res = { ok: true, tim: tim, updated: 0, cleared: 0, temuanUpdated: 0, appended: 0, deleted: 0,
              missing: [], invalid: [], conflicts: [], conflictCount: 0, at: now, rak: [], dioper: [] };
  var dioper = dioperDari_(tim, bin);
  var rakKunci = bacaRak_()[tim] || {}, admin = p.admin === true;
  var rakTerkunci = function (b) { return !!kunciRakBin_(rakKunci, b); };
  var tolakRak = function (b, it, hapus) {
    if (res.rak.length >= 500) return;
    var o = { bin: clean_(b), item: clean_(it), rak: rak_(b) };
    if (hapus) o.hapus = true;
    res.rak.push(o);
  };
  var used = {}, touched = [], edits = [], addList = [], seenNew = {}, diubah = [];   // diubah: angka lama -> baru untuk menu Riwayat
  var rekam = function (b, it, lama, baru) {
    var a = toInt_(lama);
    if ((koreksi || rakTerkunci(b)) && (a === null ? '' : a) !== baru) catat.push([now, 'TIM ' + tim, clean_(b), clean_(it), '1', a === null ? '' : a, baru, nama]);
  };

  // ---- 1. baris dataset
  rows.forEach(function (x, k) {
    x = x || {};
    var key = norm_(x.bin) + '|' + norm_(x.item), idx = -1, r = parseInt(x.r, 10), q = keyMap[key] || [], ke = parseInt(x.n, 10);
    // baris kembar (BIN + ITEM sama): urutan ke-n tetap benar walau nomor baris bergeser sesudah oper BIN
    if (q.length > 1 && ke >= 0 && ke < q.length && !used[q[ke]]) idx = q[ke];
    if (idx < 0 && r >= t.first) {
      var j = r - t.first;
      if (j < n && !used[j] && norm_(bin[j]) + '|' + norm_(item[j]) === key) idx = j;
    }
    if (idx < 0) {
      for (var m = 0; m < q.length; m++) if (!used[q[m]]) { idx = q[m]; break; }
    }
    if (idx < 0) {
      var keTim = dioper[norm_(x.bin)];
      if (keTim && res.dioper.length < 500) res.dioper.push({ bin: clean_(x.bin), item: clean_(x.item), ke: keTim.ke });
      if (res.missing.length < 500) res.missing.push({ bin: clean_(x.bin), item: clean_(x.item) });
      return;
    }
    var empty = (x.fisik === null || x.fisik === undefined || x.fisik === '');
    if (empty && x.clear !== true) return;                     // tidak ada hitungan -> abaikan
    used[idx] = true;
    if (!admin && rakTerkunci(bin[idx])) {                     // angka yang sama dibiarkan, perubahan ditolak
      var tetap = empty ? String(fis[idx]) === '' : toIntStrict_(x.fisik) !== null && toInt_(fis[idx]) === toIntStrict_(x.fisik);
      if (!tetap) tolakRak(x.bin, x.item);
      return;
    }
    if (empty) {                                               // hapus sengaja
      rekam(bin[idx], item[idx], fis[idx], '');
      if (String(fis[idx]) !== '') terhapus.push(teksHapus_('KOSONGKAN', bin[idx], item[idx], cat[idx], '', fis[idx], sta ? sta[idx] : '', nam[idx]));
      fis[idx] = ''; nam[idx] = ''; wak[idx] = ''; touched.push(idx); res.cleared++; return;
    }
    var v = toIntStrict_(x.fisik);
    if (v === null) { used[idx] = false; if (res.invalid.length < 500) res.invalid.push({ bin: clean_(x.bin), item: clean_(x.item), why: 'QTY FISIK harus bilangan bulat >= 0' }); return; }
    noteConflict_(res, fis[idx], v, nam[idx], bin[idx], item[idx]);
    rekam(bin[idx], item[idx], fis[idx], v);
    ubahAngka_(diubah, tsStr_(x.ts, now), tim, '1', bin[idx], item[idx], fis[idx], v, clean_(x.nama) || nama, nam[idx]);
    fis[idx] = v; nam[idx] = clean_(x.nama) || nama; wak[idx] = tsStr_(x.ts, now);
    if (sta && !/NO ?MOKA/i.test(String(sta[idx]))) {
      var s = statusOf_(x.status);
      sta[idx] = s || (clean_(sta[idx]) ? sta[idx] : CFG.STATUS_EXISTING);
    }
    touched.push(idx); res.updated++;
  });

  // ---- 2. item temuan (upsert berdasarkan id)
  tem.forEach(function (x) {
    x = x || {};
    var id = clean_(x.id), b2 = norm_(x.bin), i2 = norm_(x.item), c2 = norm_(x.cat), v = toIntStrict_(x.fisik);
    var why = !id ? 'id kosong' : !b2 ? 'BIN kosong' : !i2 ? 'ITEM kosong' : v === null ? 'QTY FISIK harus bilangan bulat >= 0' : '';
    if (why) { if (res.invalid.length < 500) res.invalid.push({ bin: b2, item: i2, why: why }); return; }
    if (dioper[b2]) {                                          // BIN itu sekarang milik Tim lain
      if (res.dioper.length < 500) res.dioper.push({ bin: b2, item: i2, ke: dioper[b2].ke });
      if (res.invalid.length < 500) res.invalid.push({ bin: b2, item: i2, why: 'BIN sudah dioper ke TIM ' + dioper[b2].ke });
      return;
    }
    if (idMap.hasOwnProperty(id)) {
      var idx = idMap[id];
      if (!admin && (rakTerkunci(bin[idx]) || rakTerkunci(b2))) {    // baris lama atau tujuan di rak terkunci
        if (!(norm_(bin[idx]) === b2 && norm_(item[idx]) === i2 && toInt_(fis[idx]) === v)) {
          if (res.rak.length < 500) res.rak.push({ bin: b2, item: i2, rak: rak_(rakTerkunci(b2) ? b2 : bin[idx]) });
        }
        return;
      }
      noteConflict_(res, fis[idx], v, nam[idx], b2, i2);
      rekam(b2, i2, fis[idx], v);
      ubahAngka_(diubah, tsStr_(x.ts, now), tim, '1', b2, i2, fis[idx], v, clean_(x.nama) || nama, nam[idx]);
      fis[idx] = v; nam[idx] = clean_(x.nama) || nama; wak[idx] = tsStr_(x.ts, now);
      if (sta) sta[idx] = CFG.STATUS_TEMUAN;
      edits.push({ i: idx, bin: b2, item: i2, cat: c2 });
      touched.push(idx); res.temuanUpdated++;
    } else if (!seenNew[id]) {
      seenNew[id] = true;
      if (!admin && rakTerkunci(b2)) { tolakRak(b2, i2); return; }
      addList.push({ id: id, bin: b2, item: i2, cat: c2, v: v, nama: clean_(x.nama) || nama, ts: tsStr_(x.ts, now) });
    }
  });

  // ---- 3. tulis perubahan ke baris yang sudah ada
  if (touched.length) {
    var i0 = Math.min.apply(null, touched), i1 = Math.max.apply(null, touched);
    if (sel) for (i = 0; i < touched.length; i++) { var ti = touched[i]; if (String(sel[ti]).charAt(0) !== '=') sel[ti] = selFormula_(t, t.first + ti); }
    writeCells_(t, 'FISIK', fis, i0, i1);
    if (sta) writeCells_(t, 'STATUS', sta, i0, i1);
    writeCells_(t, 'NAMA', nam, i0, i1);
    writeCells_(t, 'WAKTU', wak, i0, i1);
    if (sel) writeCells_(t, 'SEL', sel, i0, i1);
  }
  edits.forEach(function (ed) {                                // koreksi BIN/ITEM/CATEGORY item temuan
    var row = t.first + ed.i;
    if (norm_(bin[ed.i]) !== ed.bin) putText_(t, 'BIN', row, ed.bin);
    if (norm_(item[ed.i]) !== ed.item) putText_(t, 'ITEM', row, ed.item);
    if (C.CAT && ed.cat && norm_(cat[ed.i]) !== ed.cat) putText_(t, 'CAT', row, ed.cat);
  });

  // ---- 4. tambah item temuan baru di bawah data terakhir
  if (addList.length) {
    var start = t.first + lastData + 1, cnt = addList.length, need = start + cnt - 1;
    if (t.sheet.getMaxRows() < need) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), need - t.sheet.getMaxRows());
    ['BIN', 'ITEM', 'CAT', 'STATUS', 'NAMA', 'WAKTU', 'ID'].forEach(function (c) { if (C[c]) t.sheet.getRange(start, C[c], cnt, 1).setNumberFormat('@'); });
    var put = function (c, fn) { if (C[c]) t.sheet.getRange(start, C[c], cnt, 1).setValues(addList.map(function (a, j) { return [fn(a, j)]; })); };
    put('BIN', function (a) { return a.bin; });
    put('ITEM', function (a) { return a.item; });
    put('CAT', function (a) { return a.cat; });
    put('SIS', function () { return 0; });
    put('FISIK', function (a) { return a.v; });
    put('SEL', function (a, j) { return selFormula_(t, start + j); });
    put('STATUS', function () { return CFG.STATUS_TEMUAN; });
    put('NAMA', function (a) { return a.nama; });
    put('WAKTU', function (a) { return a.ts; });
    put('ID', function (a) { return a.id; });
    res.appended = cnt;
    addList.forEach(function (a) { rekam(a.bin, a.item, '', a.v); });
  }

  // ---- 5. hapus item temuan (berdasarkan id), dari bawah ke atas supaya nomor baris tidak bergeser
  var hapus = Array.isArray(p.hapus) ? p.hapus : [], inTem = {}, delIdx = [];
  tem.forEach(function (x) { if (x && x.id) inTem[clean_(x.id)] = true; });
  hapus.forEach(function (id) {
    id = clean_(id);
    if (!id || inTem[id] || !idMap.hasOwnProperty(id)) return;
    var j = idMap[id];
    if (sta && !/TEMUAN/i.test(String(sta[j]))) return;          // hanya baris BARANG TEMUAN
    if (!admin && rakTerkunci(bin[j])) { tolakRak(bin[j], item[j], true); return; }
    if (delIdx.indexOf(j) < 0) delIdx.push(j);
  });
  delIdx.sort(function (a, b) { return b - a; });
  delIdx.forEach(function (j) { rekam(bin[j], item[j], fis[j], 'dihapus'); });
  delIdx.forEach(function (j) { terhapus.push(teksHapus_('HAPUS', bin[j], item[j], cat[j], '', fis[j], CFG.STATUS_TEMUAN, nam[j])); });
  delIdx.forEach(function (j) {
    var row = t.first + j;
    if (t.sheet.getMaxRows() > CFG.HEADER_ROW + 1) t.sheet.deleteRow(row);
    else t.sheet.getRange(row, 1, 1, Math.max(t.sheet.getLastColumn(), 1)).clearContent();
  });
  res.deleted = delIdx.length;
  if (catat.length) catatKoreksi_(catat);

  terhapus.forEach(function (teks) { logBaris_(tim, nama, now, teks); });
  catatUbah_(diubah);
  logSubmit_(tim, nama, res);
  return res;
}

/* ===================================================================
   AKSI: BARIS  (tambah / ubah / hapus satu baris daftar)
   =================================================================== */
function actionBaris_(p) {
  var tim = parseTim_(p.tim), nama = clean_(p.nama) || 'APP', op = clean_(p.op).toLowerCase();
  if (op !== 'tambah' && op !== 'ubah' && op !== 'hapus') throw new Error('op harus tambah, ubah, atau hapus.');
  cekVer_(tim, p);
  var koreksi = cekKunci_(tim, p), rakKunci = bacaRak_()[tim] || {}, kenaRak = false;
  var cekRak = function (b0) {
    if (!kunciRakBin_(rakKunci, b0)) return;
    if (p.admin !== true) throw new Error('TERKUNCI: rak ' + rak_(b0) + ' TIM ' + tim + ' sudah dikunci. Hanya admin yang bisa mengubah.');
    kenaRak = true;
  };
  var sesudah = function (bin0, item0, lama, baru) {
    if (!koreksi && !kenaRak) return;
    catatKoreksi_([[now, 'TIM ' + tim, bin0, item0, '1 (' + op + ' baris)', lama, baru, nama]]);
  };
  var t = openTab_(tim, true), C = t.col, now = nowStr_();
  var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true), cat = readCol_(t, 'CAT', true), sta = readCol_(t, 'STATUS', true);
  var baru = p.baru || {}, b = norm_(baru.bin), it = norm_(baru.item), c = norm_(baru.cat), i;
  var isTemuan = function (k) { return /TEMUAN/i.test(String(sta[k])); };
  var sudahAda = function (skip) {
    for (var k = 0; k < t.n; k++) if (k !== skip && !isTemuan(k) && norm_(bin[k]) === b && norm_(item[k]) === it) return true;
    return false;
  };
  if (op !== 'hapus' && (!b || !it)) throw new Error('BIN dan ITEM wajib diisi.');

  if (op === 'tambah') {
    cekRak(b);
    if (sudahAda(-1)) throw new Error('BIN + ITEM itu sudah ada di TIM ' + tim + '.');
    var last = -1;
    for (i = 0; i < t.n; i++) if (clean_(bin[i]) || clean_(item[i])) last = i;
    var baris = t.first + last + 1;
    if (t.sheet.getMaxRows() < baris) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), baris - t.sheet.getMaxRows());
    putText_(t, 'BIN', baris, b);
    putText_(t, 'ITEM', baris, it);
    if (C.CAT) putText_(t, 'CAT', baris, c);
    if (C.STATUS) putText_(t, 'STATUS', baris, statusItem_(moka_(), it));
    if (C.SEL) t.sheet.getRange(baris, C.SEL).setValue(selFormula_(t, baris));
    logBaris_(tim, nama, now, 'TAMBAH: ' + [b, it, c].join(' | '));
    sesudah(b, it, '', '');
    return { ok: true, tim: tim, op: op, r: baris };
  }

  // cari baris lama: nomor baris dulu, lalu BIN + ITEM (harus satu-satunya)
  var key = norm_(p.bin) + '|' + norm_(p.item), idx = -1, r = parseInt(p.r, 10), cocok = [];
  var kunci = function (k) { return norm_(bin[k]) + '|' + norm_(item[k]); };
  if (r >= t.first && r - t.first < t.n && kunci(r - t.first) === key) idx = r - t.first;
  else {
    for (i = 0; i < t.n; i++) if (kunci(i) === key) cocok.push(i);
    if (cocok.length > 1) throw new Error('Ada beberapa baris BIN + ITEM yang sama. Tarik data dulu, lalu ulangi.');
    if (cocok.length === 1) idx = cocok[0];
  }
  if (idx < 0 || key === '|') throw new Error('Baris tidak ditemukan di Sheet (mungkin sudah diubah). Tarik data dulu, lalu ulangi.');
  var row = t.first + idx;
  cekRak(bin[idx]);
  if (op !== 'hapus') cekRak(b);

  if (op === 'hapus') {
    var isi = t.sheet.getRange(row, 1, 1, Math.max(t.sheet.getLastColumn(), 1)).getDisplayValues()[0];
    var ambil = function (k) { return C[k] ? clean_(isi[C[k] - 1]) : ''; };
    var catatan = 'HAPUS: ' + [ambil('BIN'), ambil('ITEM'), ambil('CAT'), 'sistem ' + ambil('SIS'), 'fisik ' + ambil('FISIK'), ambil('STATUS'), ambil('NAMA')].join(' | ');
    if (t.sheet.getMaxRows() > CFG.HEADER_ROW + 1) t.sheet.deleteRow(row);
    else t.sheet.getRange(row, 1, 1, Math.max(t.sheet.getLastColumn(), 1)).clearContent();
    logBaris_(tim, nama, now, catatan);
    sesudah(ambil('BIN'), ambil('ITEM'), ambil('FISIK'), 'dihapus');
    return { ok: true, tim: tim, op: op, r: row };
  }

  if (key !== b + '|' + it && !isTemuan(idx) && sudahAda(idx)) throw new Error('BIN + ITEM itu sudah ada di TIM ' + tim + '.');
  var qty = null;
  if (isTemuan(idx) && baru.fisik !== undefined && baru.fisik !== null) {    // jumlah hanya untuk item temuan
    qty = toIntStrict_(baru.fisik);
    if (qty === null) throw new Error('QTY FISIK harus bilangan bulat >= 0');
  }
  var sebelum = [bin[idx], item[idx], cat[idx]].join(' | '), qtyLama = clean_(t.sheet.getRange(row, C.FISIK).getDisplayValue());
  var olehLama = C.NAMA ? clean_(t.sheet.getRange(row, C.NAMA).getDisplayValue()) : '';
  if (norm_(bin[idx]) !== b) putText_(t, 'BIN', row, b);
  if (norm_(item[idx]) !== it) putText_(t, 'ITEM', row, it);
  if (C.CAT && norm_(cat[idx]) !== c) putText_(t, 'CAT', row, c);
  if (qty !== null) {
    t.sheet.getRange(row, C.FISIK).setValue(qty);
    putText_(t, 'NAMA', row, nama);
    putText_(t, 'WAKTU', row, now);
    var ganti = [];
    ubahAngka_(ganti, now, tim, '1', b, it, qtyLama, qty, nama, olehLama);
    catatUbah_(ganti);
  }
  logBaris_(tim, nama, now, 'UBAH: ' + sebelum + ' -> ' + [b, it, c].join(' | ') + (qty !== null ? ' | fisik ' + qty : ''));
  sesudah(b, it, qtyLama, qty === null ? qtyLama : qty);
  return { ok: true, tim: tim, op: op, r: row };
}

var LOG_HEAD = ['WAKTU', 'TIM', 'PETUGAS', 'DIPERBARUI', 'TEMUAN BARU', 'TEMUAN DIUBAH', 'TIDAK DITEMUKAN', 'BEDA DENGAN SEBELUMNYA', 'TEMUAN DIHAPUS', 'PERUBAHAN BARIS'];
function logBaris_(tim, nama, waktu, teks) {
  if (!CFG.LOG_SHEET) return;
  try {
    var book = ss_(), sh = book.getSheetByName(CFG.LOG_SHEET);
    if (!sh) { sh = book.insertSheet(CFG.LOG_SHEET); sh.getRange(1, 1, 1, 10).setValues([LOG_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
    sh.appendRow([waktu, tim ? 'TIM ' + tim : '-', nama, '', '', '', '', '', '', teks]);
  } catch (e) { /* log tidak boleh menggagalkan perubahan */ }
}

/* rincian satu yang dihapus, sama bentuknya dengan hapus baris; dibaca lagi oleh actionRiwayatHapus_ */
function teksHapus_(awal, bin, item, cat, sis, fisik, status, oleh) {
  return awal + ': ' + [clean_(bin), clean_(item), clean_(cat), 'sistem ' + clean_(sis), 'fisik ' + clean_(fisik), clean_(status), clean_(oleh)].join(' | ');
}

/* satu baris per angka yang diganti; angka lama kosong = isian pertama, tidak dicatat */
var UBAH_HEAD = ['WAKTU', 'TIM', 'HITUNGAN', 'BIN', 'ITEM', 'ANGKA LAMA', 'ANGKA BARU', 'DIUBAH OLEH', 'DIINPUT OLEH'];
function ubahAngka_(daftar, waktu, tim, hitungan, bin, item, lama, baru, oleh, awal) {
  var a = toInt_(lama);
  if (a === null || a === baru) return;
  daftar.push([waktu, 'TIM ' + tim, hitungan, clean_(bin), clean_(item), a, baru, clean_(oleh), clean_(awal)]);
}

function catatUbah_(baris) {
  if (!baris.length || !CFG.UBAH_SHEET) return;
  try {
    var book = ss_(), sh = book.getSheetByName(CFG.UBAH_SHEET), lebar = UBAH_HEAD.length;
    if (!sh) { sh = book.insertSheet(CFG.UBAH_SHEET); sh.setFrozenRows(1); sh.getRange(1, 1, 1, lebar).setValues([UBAH_HEAD]).setFontWeight('bold'); }
    var mulai = sh.getLastRow() + 1, akhir = mulai + baris.length - 1;
    if (sh.getMaxRows() < akhir) sh.insertRowsAfter(sh.getMaxRows(), akhir - sh.getMaxRows());
    sh.getRange(mulai, 1, baris.length, 5).setNumberFormat('@');
    sh.getRange(mulai, 8, baris.length, 2).setNumberFormat('@');
    sh.getRange(mulai, 1, baris.length, lebar).setValues(baris);
  } catch (e) { /* log tidak boleh menggagalkan kiriman */ }
}

/* isi kolom WAKTU: teks, atau tanggal bila tabnya pernah diedit tangan */
function waktuSel_(v, tz) {
  return Object.prototype.toString.call(v) === '[object Date]' ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm:ss') : clean_(v);
}

/* AKSI: RIWAYAT PERUBAHAN (menu Riwayat di aplikasi): dibaca dari LOG_UBAH, 1000 terbaru */
function actionRiwayatUbah_() {
  var book = ss_(), sh = CFG.UBAH_SHEET ? book.getSheetByName(CFG.UBAH_SHEET) : null;
  var n = sh ? Math.max(sh.getLastRow() - 1, 0) : 0, ambil = Math.min(n, 1000);
  var v = ambil ? sh.getRange(n - ambil + 2, 1, ambil, UBAH_HEAD.length).getValues() : [], tz = book.getSpreadsheetTimeZone();
  var rows = v.reverse().map(function (r) {
    return { waktu: waktuSel_(r[0], tz), tim: parseInt(String(r[1]).replace(/\D/g, ''), 10) || 0, hitungan: String(r[2]),
             bin: String(r[3]), item: String(r[4]), lama: r[5], baru: r[6], oleh: String(r[7]), input: String(r[8]) };
  });
  return { ok: true, total: n, rows: rows };
}

/* AKSI: RIWAYAT HAPUS (menu Riwayat di aplikasi): dibaca dari LOG_APP, terbaru di atas */
function actionRiwayatHapus_() {
  var book = ss_(), sh = CFG.LOG_SHEET ? book.getSheetByName(CFG.LOG_SHEET) : null, out = [], rinci = {};
  var n = sh ? sh.getLastRow() - 1 : 0;
  var v = n > 0 ? sh.getRange(2, 1, n, 10).getValues() : [], tz = book.getSpreadsheetTimeZone();
  v.forEach(function (r) {
    var waktu = waktuSel_(r[0], tz);
    var tim = parseInt(String(r[1]).replace(/\D/g, ''), 10) || 0, teks = String(r[9] || '');
    var catat = function (jenis, bin, item, qty, input) {
      out.push({ waktu: waktu, tim: tim, oleh: clean_(r[2]), jenis: jenis, bin: bin, item: item, qty: qty, input: input });
    };
    var ds = /^HAPUS DATASET: (.*)$/.exec(teks), m = /^(HAPUS|KOSONGKAN): (.*)$/.exec(teks);
    if (ds) catat('dataset', '', ds[1], '', '');
    else if (m) {
      var p = m[2].split('|'), a = p.map(function (s) { return s.trim(); }), k = a.length;
      if (k < 7) return catat('baris', '', m[2], '', '');
      var jenis = m[1] === 'KOSONGKAN' ? 'isian' : /TEMUAN/i.test(a[k - 2]) ? 'temuan' : 'baris';
      if (jenis === 'temuan') rinci[waktu + '|' + tim] = true;
      catat(jenis, a[0], p.slice(1, k - 5).join('|').trim(), a[k - 3].replace(/^fisik ?/, ''), a[k - 1]);
    } else if (!teks && Number(r[8]) > 0) catat('lama', '', Number(r[8]) + ' item temuan (rincian belum dicatat waktu itu)', '', '');
  });
  // baris ringkasan kiriman hanya dipakai bila rinciannya tidak ada
  out = out.filter(function (x) { return !(x.jenis === 'lama' && rinci[x.waktu + '|' + x.tim]); }).reverse();
  return { ok: true, total: out.length, rows: out.slice(0, 1000) };
}

function noteConflict_(res, old, now, oldNama, bin, item) {
  if (old === '' || old === null || old === undefined || String(old).charAt(0) === '=') return;
  if (Number(old) === now) return;
  res.conflictCount++;
  if (res.conflicts.length < 30) res.conflicts.push({ bin: clean_(bin), item: clean_(item), lama: Number(old), baru: now, oleh: clean_(oldNama) });
}

function logSubmit_(tim, nama, res) {
  if (!CFG.LOG_SHEET) return;
  try {
    var book = ss_(), sh = book.getSheetByName(CFG.LOG_SHEET);
    if (!sh) { sh = book.insertSheet(CFG.LOG_SHEET); sh.getRange(1, 1, 1, 10).setValues([LOG_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
    sh.appendRow([res.at, 'TIM ' + tim, nama, res.updated + res.cleared, res.appended, res.temuanUpdated, res.missing.length, res.conflictCount, res.deleted]);
  } catch (e) { /* log tidak boleh menggagalkan kiriman */ }
}

/* ===================================================================
   AKSI: IMPORT & KOSONGKAN DATASET (dari menu Dataset di aplikasi)
   =================================================================== */
function datasetVer_(tim) { return PropertiesService.getScriptProperties().getProperty('DS_' + tim) || ''; }
function gantiVer_(tim) {
  var v = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 100000);
  PropertiesService.getScriptProperties().setProperty('DS_' + tim, v);
  return v;
}
function cekVer_(tim, p) {
  var v = datasetVer_(tim);
  if (v && clean_(p.ver) !== v) throw new Error('DATASET_DIGANTI: dataset TIM ' + tim + ' sudah diganti. Muat ulang aplikasi.');
}

// salinan tab (tersembunyi) sebelum isinya diganti atau dihapus
function arsipkan_(t, tim) {
  if (t.n < 1) return '';
  var book = ss_(), awal = CFG.ARCHIVE_PREFIX + CFG.TAB_PREFIX + tim + ' ';
  var nama = awal + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  var n = 1; while (book.getSheetByName(nama + (n > 1 ? ' (' + n + ')' : ''))) n++;
  if (n > 1) nama += ' (' + n + ')';
  var salinan = t.sheet.copyTo(book).setName(nama);
  salinan.hideSheet();
  var lama = book.getSheets().filter(function (s) { return s.getName().indexOf(awal) === 0; })
    .sort(function (x, y) { return x.getName() < y.getName() ? -1 : 1; });
  while (lama.length > CFG.ARCHIVE_KEEP) book.deleteSheet(lama.shift());
  return nama;
}
function kosongkanIsi_(t) {
  if (t.n > 0) t.sheet.getRange(t.first, 1, t.n, Math.max(t.sheet.getLastColumn(), 1)).clearContent();
}

// tab TIM dengan semua kolom yang dipakai; dibuat bila belum ada
function siapkanTab_(tim) {
  var book = ss_(), sheet = findTab_(tim);
  if (!sheet) { sheet = book.insertSheet(CFG.TAB_PREFIX + tim); sheet.setFrozenRows(1); }
  var col = mapCols_(sheet);
  [['BIN', 'BIN'], ['ITEM', 'ITEM'], ['CAT', 'CATEGORY'], ['SIS', 'QTY SISTEM'], ['FISIK', 'QTY FISIK'], ['SEL', 'SELISIH'], ['STATUS', 'STATUS']].forEach(function (k) {
    if (col[k[0]]) return;
    var c = sheet.getLastColumn() + 1;
    sheet.getRange(CFG.HEADER_ROW, c).setValue(k[1]).setFontWeight('bold');
    col[k[0]] = c;
  });
  return openTab_(tim, true);
}

function actionImport_(p) {
  var tim = parseTim_(p.tim), nama = clean_(p.nama) || 'APP', mode = clean_(p.mode).toLowerCase();
  if (mode !== 'ganti' && mode !== 'tambah') throw new Error('mode harus ganti atau tambah.');
  var masuk = Array.isArray(p.rows) ? p.rows : [];
  if (!masuk.length) throw new Error('Tidak ada baris untuk diimport.');
  if (masuk.length > CFG.MAX_ROWS_PER_REQUEST) throw new Error('Terlalu banyak baris dalam satu kiriman (maks ' + CFG.MAX_ROWS_PER_REQUEST + ').');
  if (mode === 'tambah' && p.lanjutan) cekVer_(tim, p);
  if (mode === 'tambah') cekKunci_(tim); else hapusKunci_(tim);    // dataset diganti: hitungan mulai dari awal

  var t = siapkanTab_(tim), C = t.col, now = nowStr_();
  var baris = [], ada = {}, lewat = 0, last = -1, i;
  var arsip = '';
  if (mode === 'ganti') { arsip = arsipkan_(t, tim); kosongkanIsi_(t); }
  else {
    var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true), sta = readCol_(t, 'STATUS', true);
    // p.ganda = sambungan dari mode ganti: semua baris file ditulis apa adanya
    for (i = 0; i < t.n; i++) {
      if (!clean_(bin[i]) && !clean_(item[i])) continue;
      last = i;
      if (!/TEMUAN/i.test(String(sta[i]))) ada[norm_(bin[i]) + '|' + norm_(item[i])] = true;
    }
  }
  masuk.forEach(function (x) {
    var b = norm_(x && x[0]), it = norm_(x && x[1]), key = b + '|' + it, sis = toInt_(x && x[3]);
    if (!b || !it || (mode === 'tambah' && !p.ganda && ada[key])) { lewat++; return; }
    if (!p.ganda) ada[key] = mode === 'tambah';
    baris.push([b, it, norm_(x[2]), sis === null ? 0 : sis]);
  });

  if (baris.length) {
    var start = t.first + last + 1, cnt = baris.length, need = start + cnt - 1;
    if (t.sheet.getMaxRows() < need) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), need - t.sheet.getMaxRows());
    ['BIN', 'ITEM', 'CAT', 'STATUS', 'NAMA', 'WAKTU', 'ID'].forEach(function (c) { if (C[c]) t.sheet.getRange(start, C[c], cnt, 1).setNumberFormat('@'); });
    var put = function (c, fn) { if (C[c]) t.sheet.getRange(start, C[c], cnt, 1).setValues(baris.map(function (r, j) { return [fn(r, j)]; })); };
    put('BIN', function (r) { return r[0]; });
    put('ITEM', function (r) { return r[1]; });
    put('CAT', function (r) { return r[2]; });
    put('SIS', function (r) { return r[3]; });
    put('SEL', function (r, j) { return selFormula_(t, start + j); });
    var moka = moka_();
    put('STATUS', function (r) { return statusItem_(moka, r[1]); });
  }
  var ver = (p.lanjutan || mode === 'tambah') ? datasetVer_(tim) : gantiVer_(tim);
  logBaris_(tim, nama, now, 'IMPORT (' + mode + '): ' + baris.length + ' baris' + (arsip ? ', isi lama di tab ' + arsip : ''));
  return { ok: true, tim: tim, ditulis: baris.length, dilewati: lewat, arsip: arsip, ver: ver };
}

function actionKosongkan_(p) {
  var tim = parseTim_(p.tim), nama = clean_(p.nama) || 'APP';
  var t = openTab_(tim, false), jumlah = 0;
  var bin = readCol_(t, 'BIN', true), item = readCol_(t, 'ITEM', true);
  for (var i = 0; i < t.n; i++) if (clean_(bin[i]) || clean_(item[i])) jumlah++;
  var arsip = arsipkan_(t, tim);
  kosongkanIsi_(t);
  hapusKunci_(tim);
  var ver = gantiVer_(tim);
  logBaris_(tim, nama, nowStr_(), 'HAPUS DATASET: ' + jumlah + ' baris' + (arsip ? ', disalin ke tab ' + arsip : ''));
  return { ok: true, tim: tim, dihapus: jumlah, arsip: arsip, ver: ver };
}

/* ===================================================================
   AKSI: SUBMIT & KUNCI HITUNGAN 1, LALU HITUNGAN 2
   Hitungan 1 tinggal di tab TIM dan tidak ditimpa. Hitungan 2 per ITEM: item yang
   semua BIN-nya (di semua TIM) sudah dihitung dan raknya terkunci, jumlahnya beda
   dengan QTY SISTEM item itu, DAN ada BIN yang selisih (QTY FISIK beda dengan QTY
   SISTEM di tab TIM, yang negatif dianggap 0), otomatis masuk tab HITUNGAN 2. Yang
   masuk hanya BIN yang selisih; BIN yang cocok tidak dihitung ulang. Barisnya belum
   milik Tim mana pun sampai admin membagikannya (kolom DIHITUNG OLEH). Dihitung
   tanpa melihat angka sistem maupun angka pertama.
   Isinya baru terlihat dan bisa diisi setelah admin buka kunci
   (tab BUKA HITUNGAN 2), dengan kunci per rak sendiri.
   Angka akhir = HITUNG 2 bila ada, selain itu QTY FISIK. Koreksi admin
   sesudah dikunci dicatat di tab KOREKSI.
   =================================================================== */
var KUNCI_HEAD = ['TIM', 'HITUNG 2 OLEH', 'PIC HITUNG 1', 'WAKTU KUNCI 1', 'PIC HITUNG 2', 'SUBMIT 2 OLEH', 'WAKTU KUNCI 2'];
var H2_HEAD = ['TIM', 'BIN', 'ITEM', 'CATEGORY', 'QTY SISTEM', 'HITUNG 1', 'HITUNG 2', 'SELISIH', 'STATUS', 'PIC HITUNG 1', 'PIC HITUNG 2', 'WAKTU HITUNG 2',
               'DIHITUNG OLEH', 'RAK 2 DIKUNCI OLEH', 'WAKTU KUNCI RAK 2', 'SUBMIT 2 BARIS OLEH', 'WAKTU SUBMIT 2 BARIS'];
var H2_TEKS = [1, 2, 3, 4, 9, 10, 11, 12, 13, 14, 15, 16, 17];
var KOREKSI_HEAD = ['WAKTU', 'TIM', 'BIN', 'ITEM', 'HITUNGAN', 'ANGKA LAMA', 'ANGKA BARU', 'OLEH'];

function pasanganAwal_(tim) { return tim; }   // hanya untuk hasil dari versi lama; sekarang penghitung ditentukan per baris (kolom DIHITUNG OLEH)
function namaPetugas_(v) { return clean_(v).replace(/^[=+\-@]+/, '').slice(0, 40); }

function bacaKunci_() {
  var info = {};
  for (var t = 1; t <= CFG.TIM_MAX; t++) info[t] = { oleh2: pasanganAwal_(t), oleh: '', waktu: '', pic2: '', oleh3: '', waktu2: '' };
  // isian kolom B berlaku hanya pada judul baru; tab lama berisi tim pasangan bawaan versi sebelumnya
  var sh = ss_().getSheetByName(CFG.KUNCI_SHEET), pilih = !!sh && sh.getRange(1, 2).getDisplayValue() === KUNCI_HEAD[1];
  bacaTabel_(CFG.KUNCI_SHEET, KUNCI_HEAD.length).forEach(function (b) {
    var tim = parseInt(clean_(b[0]).replace(/\D/g, ''), 10), p = parseInt(clean_(b[1]).replace(/\D/g, ''), 10);
    if (!info[tim]) return;
    var k = info[tim];
    if (pilih && info[p]) k.oleh2 = p;
    k.oleh = clean_(b[2]); k.waktu = clean_(b[3]); k.pic2 = clean_(b[4]); k.oleh3 = clean_(b[5]); k.waktu2 = clean_(b[6]);
  });
  return info;
}
function tulisKunci_(info) {
  var baris = [];
  for (var t = 1; t <= CFG.TIM_MAX; t++) {
    var k = info[t];
    baris.push(['TIM ' + t, 'TIM ' + k.oleh2, k.oleh, k.waktu, k.pic2, k.oleh3, k.waktu2]);
  }
  tulisTabel_(CFG.KUNCI_SHEET, KUNCI_HEAD, baris, KUNCI_HEAD.length);
}
function ringkasKunci_(k) {
  return { terkunci: !!k.waktu, oleh: k.oleh, waktu: k.waktu, oleh2: k.oleh2, pic2: k.pic2,
           terkunci2: !!k.waktu2, oleh3: k.oleh3, waktu2: k.waktu2 };
}
// true = sudah dikunci dan yang mengubah admin (koreksi). Selain admin ditolak.
function cekKunci_(tim, p) {
  if (!bacaKunci_()[tim].waktu) return false;
  if (p && p.admin === true) return true;
  throw new Error('TERKUNCI: hitungan 1 TIM ' + tim + ' sudah disubmit dan dikunci. Hanya admin yang bisa mengubah.');
}
// dataset TIM diganti: kunci dilepas, daftar hitungan 2 lama dibuang (angkanya dicatat)
function hapusKunci_(tim) {
  var rak = bacaRak_(); if (rak[tim]) { delete rak[tim]; tulisRak_(rak); }
  var rak2 = bacaRak_(CFG.RAK2_SHEET); if (rak2[tim]) { delete rak2[tim]; tulisRak_(rak2, CFG.RAK2_SHEET); }
  var ingat = bacaBagi_(), basi = Object.keys(ingat).filter(function (x) { return ingat[x].tim === tim; });
  if (basi.length) { basi.forEach(function (x) { delete ingat[x]; }); tulisBagi_(ingat); }
  var info = bacaKunci_(), k = info[tim];
  if (k.waktu || k.waktu2) { k.oleh = ''; k.waktu = ''; k.oleh3 = ''; k.waktu2 = ''; tulisKunci_(info); }
  var semua = bacaH2_(), milik = semua.filter(function (x) { return x.tim === tim; });
  if (!milik.length) return;
  var now = nowStr_(), sisa = semua.filter(function (x) { return x.tim !== tim; });
  catatKoreksi_(milik.filter(function (x) { return x.h2 !== null; }).map(function (x) {
    return [now, 'TIM ' + tim, x.bin, x.item, '2 (dataset diganti)', x.h2, '', x.pic2];
  }));
  tulisH2_(sisa); tulisRak2_(sisa);
}

var BAGI2_HEAD = ['TIM', 'BIN', 'ITEM', 'TEMUAN', 'DIHITUNG OLEH'];
function kunciBagi_(x) { return x.tim + '|' + kunciH2_(x.bin, x.item, x.temuan); }
function bacaBagi_() {
  var out = {}, angka = function (v) { return parseInt(clean_(v).replace(/\D/g, ''), 10) || 0; };
  bacaTabel_(CFG.BAGI2_SHEET, BAGI2_HEAD.length).forEach(function (b) {
    var x = { tim: angka(b[0]), bin: clean_(b[1]), item: clean_(b[2]), temuan: !!clean_(b[3]), oleh: angka(b[4]) };
    if (x.tim && x.oleh) out[kunciBagi_(x)] = x;
  });
  return out;
}
function tulisBagi_(ingat) {
  tulisTabel_(CFG.BAGI2_SHEET, BAGI2_HEAD, Object.keys(ingat).map(function (k) { var x = ingat[k]; return ['TIM ' + x.tim, x.bin, x.item, x.temuan ? 'TEMUAN' : '', 'TIM ' + x.oleh]; }), BAGI2_HEAD.length);
}
function kunciH2_(bin, item, temuan) { return norm_(bin) + '|' + norm_(item) + '|' + (temuan ? 'T' : ''); }

function bacaH2_() {
  var sh = ss_().getSheetByName(CFG.H2_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var isi = sh.getRange(1, 1, sh.getLastRow(), H2_HEAD.length).getValues();
  // tab dari versi lama: baris yang sudah ada hasilnya tetap milik Tim yang menghitungnya, sisanya belum dibagikan
  var info = clean_(isi.shift()[12]) === H2_HEAD[12] ? null : bacaKunci_();
  return isi.map(function (v, i) {
    return { baris: i + 2, tim: parseInt(clean_(v[0]).replace(/\D/g, ''), 10), bin: clean_(v[1]), item: clean_(v[2]), cat: clean_(v[3]),
             sis: toInt_(v[4]) || 0, h1: toInt_(v[5]), h2: toInt_(v[6]), temuan: /TEMUAN/i.test(String(v[8])),
             pic1: clean_(v[9]), pic2: clean_(v[10]), waktu: clean_(v[11]), oleh: parseInt(clean_(v[12]).replace(/\D/g, ''), 10) || 0,      // Tim penghitung ulang, 0 = belum dibagikan
             rakOleh: clean_(v[13]), rakWaktu: clean_(v[14]), subOleh: clean_(v[15]), subWaktu: clean_(v[16]) };
  }).filter(function (x) {
    if (!(x.tim >= 1 && x.tim <= CFG.TIM_MAX && (x.bin || x.item))) return false;
    if (info && !x.oleh && x.h2 !== null) x.oleh = info[x.tim].oleh2;
    return true;
  });
}
// ditimpa di tempat, sisa baris lama baru dibersihkan sesudahnya
function tulisH2_(daftar) {
  var book = ss_(), sh = book.getSheetByName(CFG.H2_SHEET), lebar = H2_HEAD.length;
  if (!sh) { sh = book.insertSheet(CFG.H2_SHEET); sh.setFrozenRows(1); }
  var lama = sh.getLastRow(), tinggi = daftar.length + 1;
  if (sh.getMaxRows() < tinggi) sh.insertRowsAfter(sh.getMaxRows(), tinggi - sh.getMaxRows());
  sh.getRange(1, 1, 1, lebar).setValues([H2_HEAD]).setFontWeight('bold');
  if (daftar.length) {
    var moka = moka_();
    H2_TEKS.forEach(function (c) { sh.getRange(2, c, daftar.length, 1).setNumberFormat('@'); });
    sh.getRange(2, 1, daftar.length, lebar).setValues(daftar.map(function (x) {
      return ['TIM ' + x.tim, x.bin, x.item, x.cat, x.sis, x.h1 === null ? '' : x.h1, x.h2 === null ? '' : x.h2, x.h2 === null ? '' : x.h2 - x.sis,
              x.temuan ? CFG.STATUS_TEMUAN : statusItem_(moka, x.item), x.pic1, x.pic2, x.waktu,
              x.oleh ? 'TIM ' + x.oleh : '', x.rakOleh || '', x.rakWaktu || '', x.subOleh || '', x.subWaktu || ''];
    }));
  }
  if (lama > tinggi) sh.getRange(tinggi + 1, 1, lama - tinggi, lebar).clearContent();
}

function catatKoreksi_(baris) {
  if (!baris.length) return;
  var book = ss_(), sh = book.getSheetByName(CFG.KOREKSI_SHEET), lebar = KOREKSI_HEAD.length;
  if (!sh) { sh = book.insertSheet(CFG.KOREKSI_SHEET); sh.setFrozenRows(1); sh.getRange(1, 1, 1, lebar).setValues([KOREKSI_HEAD]).setFontWeight('bold'); }
  var mulai = sh.getLastRow() + 1, akhir = mulai + baris.length - 1;
  if (sh.getMaxRows() < akhir) sh.insertRowsAfter(sh.getMaxRows(), akhir - sh.getMaxRows());
  sh.getRange(mulai, 1, baris.length, 5).setNumberFormat('@');
  sh.getRange(mulai, 1, baris.length, lebar).setValues(baris);
}

/* ---------- Hitungan 2 per item ----------
   Daftarnya disusun ulang hanya bila ada yang berubah (rak dikunci/dibuka, koreksi, temuan, QTY SISTEM, dataset),
   dan baru dikerjakan saat daftarnya dibaca, supaya mengunci rak tetap cepat. */
var ATURAN_H2 = 'aturan 4';      // ganti bila syarat di susunItem2_ berubah, supaya daftar yang sudah ada disusun ulang
var JEDA_H2 = 60000;             // jarak terpendek antar penyusunan otomatis; Muat ulang oleh admin tidak menunggu
function tandaiH2_() { PropertiesService.getScriptProperties().setProperty('H2_SEGAR', 'ubah ' + Date.now() + ' ' + Math.random()); }
/* Bahan (tab TIM dan QTY SISTEM) dibaca TANPA menahan antrean, karena itu bagian terlamanya. Antrean hanya ditahan sebentar:
   - sebelum membaca, untuk mencatat tanda perubahan terakhir. Semua aksi yang mengubah bahan mengganti tanda itu lebih dulu
   - saat menulis. Bila tandanya sudah berganti, bahannya basi: dibuang, dan disusun lagi pada pembacaan berikutnya */
function segarkanH2_(paksa) {
  var props = PropertiesService.getScriptProperties(), tanda = null;
  var isi = function (k) { return props.getProperty(k) || ''; };
  var dikerjakan = function () { return Date.now() - (Number(isi('H2_JALAN')) || 0) < 90000; };      // sedang disusun permintaan lain
  var umur = function () { var a = isi('H2_WAKTU').split('|'); return a[0] === ATURAN_H2 ? Date.now() - Number(a[1]) : Infinity; };
  if (!paksa && (isi('H2_SEGAR') === ATURAN_H2 || umur() < JEDA_H2 || dikerjakan())) return;          // daftar terakhir masih dipakai
  try {
    withLock_(function () {
      if (!paksa && (isi('H2_SEGAR') === ATURAN_H2 || dikerjakan())) return;
      tanda = isi('H2_SEGAR'); props.setProperty('H2_JALAN', String(Date.now()));
    }, paksa ? 30000 : 2000);
    if (tanda === null) return;
    var bahan = bahanH2_();
    withLock_(function () {
      var basi = isi('H2_SEGAR') !== tanda;
      if (basi && !paksa && umur() < 300000) return;             // lebih dari 5 menit belum berhasil: dibaca ulang di dalam antrean
      susunItem2_(basi ? bahanH2_() : bahan);
      props.setProperty('H2_SEGAR', ATURAN_H2);
      props.setProperty('H2_WAKTU', ATURAN_H2 + '|' + Date.now());
    });
  } catch (e) { if (paksa && !/sibuk/.test(String(e && e.message))) throw e; }        // daftar terakhir dulu, disusun pada pembacaan berikutnya
  finally { if (tanda !== null) props.setProperty('H2_JALAN', ''); }
}
// tab yang ada tetapi gagal dibaca membatalkan penyusunan: kalau dilewati, hasil hitungan 2 Tim itu ikut hilang
function bahanH2_() {
  var out = { stok: actionStok_().rows, tim: {} };
  for (var t = 1; t <= CFG.TIM_MAX; t++) out.tim[t] = findTab_(t) ? barisTim_(t) : null;
  return out;
}

function barisTim_(tim) {
  var t = openTab_(tim, false), C = t.col, out = [];
  if (t.n < 1) return out;
  var lebar = Math.max(C.BIN, C.ITEM, C.CAT || 0, C.SIS || 0, C.FISIK || 0, C.STATUS || 0), rg = t.sheet.getRange(t.first, 1, t.n, lebar);
  var v = rg.getValues(), d = rg.getDisplayValues(), sel = function (m, i, k) { return C[k] ? m[i][C[k] - 1] : ''; };
  for (var i = 0; i < t.n; i++) {
    var b = clean_(sel(d, i, 'BIN')), it = clean_(sel(d, i, 'ITEM'));
    if (!b && !it) continue;
    var temuan = /TEMUAN/i.test(String(sel(d, i, 'STATUS')));
    out.push({ tim: tim, bin: b, item: it, cat: clean_(sel(d, i, 'CAT')), temuan: temuan, kunci: kunciH2_(b, it, temuan), sis: toInt_(sel(v, i, 'SIS')) || 0, f: toInt_(sel(v, i, 'FISIK')), a: null });
  }
  return out;
}

// Item masuk bila semua lokasinya terisi dan terkunci, jumlahnya beda dengan QTY SISTEM item, dan ada BIN yang selisih. Yang masuk hanya BIN yang selisih.
// Item yang selisih tetapi semua BIN-nya cocok tidak masuk: menghitung ulang tidak akan mengubahnya.
// Item yang sudah punya hasil hitungan 2 tetap di daftar. Hasil bertahan selama hitungan 1 barisnya tidak berubah.
function susunItem2_(bahan) {
  var stok = {}, adaStok = false;
  bahan.stok.forEach(function (r) { stok['~' + r[0]] = r[2]; adaStok = true; });
  if (!adaStok) return;                                          // tanpa QTY SISTEM per item, selisih belum bisa ditentukan
  var info = bacaKunci_(), rak = bacaRak_(), now = nowStr_(), lamaSemua = bacaH2_(), semua = [], batal = [], item = {}, ingat = bacaBagi_(), ingatTadi = Object.keys(ingat).join();
  for (var tim = 1; tim <= CFG.TIM_MAX; tim++) {
    var milik = bahan.tim[tim], lama = {}, kunci = rak[tim] || {};
    if (!milik) continue;                                         // tab TIM belum ada
    lamaSemua.forEach(function (x) { if (x.tim === tim) { var k = kunciH2_(x.bin, x.item, x.temuan); (lama[k] = lama[k] || []).push(x); } });
    // baris kembar dibedakan lewat hitungan 1, lalu QTY SISTEM
    [true, false].forEach(function (pakaiSis) {
      milik.forEach(function (x) {
        var q = lama[x.kunci];
        if (x.a || !q) return;
        for (var m = 0; m < q.length; m++) if (q[m].h1 === x.f && (!pakaiSis || q[m].sis === x.sis)) { x.a = q.splice(m, 1)[0]; return; }
      });
    });
    milik.forEach(function (x) {
      var k = '~' + norm_(x.item), o = item[k] = item[k] || { h1: 0, siap: true, ada: false, beda: false }, r = kunciRakBin_(kunci, x.bin);
      x.k = k; x.pic1 = info[tim].oleh || (r ? r.oleh : ''); x.dulu = x.a || (lama[x.kunci] || [])[0];
      if (!info[tim].waktu && (!r || x.f === null)) o.siap = false;
      o.h1 += x.f || 0;
      x.beda = (x.f || 0) !== Math.max(x.sis, 0); if (x.beda) o.beda = true;      // sistem BIN yang negatif dianggap 0
      if (x.a && x.a.h2 !== null) o.ada = true;
    });
    Object.keys(lama).forEach(function (k) {                      // hitungan 1-nya berubah atau barisnya hilang: hasil ulang tidak berlaku, angkanya dicatat
      lama[k].forEach(function (a) { if (a.h2 !== null) batal.push([now, 'TIM ' + tim, a.bin, a.item, '2 (batal: hitungan 1 berubah)', a.h2, '', a.pic2]); });
    });
    semua = semua.concat(milik);
  }
  var baru = semua.filter(function (x) {
    var o = item[x.k]; if (x.a && x.a.h2 !== null) return true;                        // sudah ada hasilnya: tidak dibuang
    return x.beda && (o.ada || (o.siap && o.h1 !== (stok[x.k] || 0)));
  }).map(function (x) {
    var a = x.a || {}, ulang = !!x.a && x.a.h2 !== null;
    return { tim: x.tim, bin: x.bin, item: x.item, cat: x.cat, temuan: x.temuan, sis: x.sis, h1: x.f, h2: ulang ? a.h2 : null,
             pic1: x.pic1, pic2: ulang ? a.pic2 : '', waktu: ulang ? a.waktu : '', oleh: x.dulu ? x.dulu.oleh : (ingat[kunciBagi_(x)] || {}).oleh || 0,
             rakOleh: a.rakOleh || '', rakWaktu: a.rakWaktu || '', subOleh: a.subOleh || '', subWaktu: a.subWaktu || '' };
  });
  var masih = {};
  baru.forEach(function (x) { var k = kunciBagi_(x); masih[k] = true; delete ingat[k]; });
  lamaSemua.forEach(function (x) { var k = kunciBagi_(x); if (x.oleh && !masih[k]) ingat[k] = x; });
  if (Object.keys(ingat).join() !== ingatTadi) tulisBagi_(ingat);
  var cap = function (d) { return JSON.stringify(d.map(function (x) { return [x.tim, x.bin, x.item, x.cat, x.temuan, x.sis, x.h1, x.h2, x.pic1, x.oleh, x.rakWaktu, x.subWaktu]; })); };
  if (cap(lamaSemua) !== cap(baru)) { tulisH2_(baru); tulisRak2_(baru); }
  var tadi = JSON.stringify(info);
  for (var n = 1; n <= CFG.TIM_MAX; n++) rekapKunci2_(info, n, baru);
  if (JSON.stringify(info) !== tadi) tulisKunci_(info);
  catatKoreksi_(batal);
}
// berapa item di Hitungan 2, dan berapa yang semua BIN selisihnya sudah dihitung ulang
function ringkasItem2_(semua) {
  var peta = {}, out = { masuk: 0, selesai: 0 };
  semua.forEach(function (x) { var k = '~' + norm_(x.item); peta[k] = (peta[k] === undefined || peta[k]) && x.h2 !== null; });
  Object.keys(peta).forEach(function (k) { out.masuk++; if (peta[k]) out.selesai++; });
  return out;
}
// simpan angka hitungan 2: hanya sel baris yang berubah
function tulisIsiH2_(semua, kena) {
  if (kena.length > 60) return tulisH2_(semua);
  var sh = ss_().getSheetByName(CFG.H2_SHEET);
  kena.forEach(function (x) {
    sh.getRange(x.baris, 7, 1, 2).setValues([[x.h2 === null ? '' : x.h2, x.h2 === null ? '' : x.h2 - x.sis]]);
    sh.getRange(x.baris, 11, 1, 2).setValues([[x.pic2, x.waktu]]);
  });
}

/* ---------- penghitung ulang per baris dan kunci hitungan 2 ---------- */
// baris milik TIM target yang dibagikan admin ke TIM tim
function bagian2_(semua, tim, target) { return semua.filter(function (x) { return x.tim === target && x.oleh === tim; }); }
function disubmit2_(baris) { return baris.length > 0 && baris.every(function (x) { return !!x.subWaktu; }); }
function unik_(a) { return a.filter(function (v, i) { return v && a.indexOf(v) === i; }); }
// status submit hitungan 2 satu Tim (pemilik data) diturunkan dari barisnya
function rekapKunci2_(info, tim, semua) {
  var k = info[tim], milik = semua.filter(function (x) { return x.tim === tim; }), penuh = disubmit2_(milik);
  k.waktu2 = penuh ? milik.map(function (x) { return x.subWaktu; }).sort().pop() : '';
  k.oleh3 = penuh ? unik_(milik.map(function (x) { return x.subOleh; })).join(', ') : '';
}
// rak yang semua barisnya (di daftar itu) sudah dikunci
function petaRak_(baris) {
  var out = {}, terbuka = {};
  baris.forEach(function (x) {
    var r = rak_(x.bin);
    if (!x.rakWaktu) terbuka[r] = true; else out[r] = { oleh: x.rakOleh, waktu: x.rakWaktu };
  });
  Object.keys(terbuka).forEach(function (r) { delete out[r]; });
  return out;
}
// rak yang punya baris terkunci (untuk tombol buka kunci admin dan tab KUNCI RAK HITUNGAN 2)
function rakAda_(baris) {
  var out = {};
  baris.forEach(function (x) { if (x.rakWaktu) out[rak_(x.bin)] = { oleh: x.rakOleh, waktu: x.rakWaktu }; });
  return out;
}
function tulisRak2_(semua) {
  var out = {};
  for (var t = 1; t <= CFG.TIM_MAX; t++) out[t] = rakAda_(semua.filter(function (x) { return x.tim === t; }));
  tulisRak_(out, CFG.RAK2_SHEET);
}

function actionKunci_(p) {
  var tim = parseTim_(p.tim), nama = namaPetugas_(p.nama);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  cekVer_(tim, p);
  var info = bacaKunci_();
  if (!info[tim].waktu) {
    info[tim].oleh = nama; info[tim].waktu = nowStr_(); info[tim].oleh3 = ''; info[tim].waktu2 = '';
    tulisKunci_(info);
    logBaris_(tim, nama, info[tim].waktu, 'SUBMIT & KUNCI hitungan 1');
  }
  var selisih = bacaH2_().filter(function (x) { return x.tim === tim; }).length;
  return { ok: true, tim: tim, kunci: ringkasKunci_(info[tim]), selisih: selisih };
}

function actionBukaKunci_(p) {
  var tim = parseTim_(p.tim), nama = namaPetugas_(p.nama) || 'ADMIN', dua = parseInt(p.hitungan, 10) === 2;
  var info = bacaKunci_(), k = info[tim], semua = bacaH2_();
  var disubmit = semua.filter(function (x) { return x.tim === tim && x.subWaktu; });
  if (dua ? (k.waktu2 || disubmit.length) : k.waktu) {
    k.oleh3 = ''; k.waktu2 = '';
    if (!dua) { k.oleh = ''; k.waktu = ''; }
    tulisKunci_(info);
    if (disubmit.length) { disubmit.forEach(function (x) { x.subOleh = ''; x.subWaktu = ''; }); tulisH2_(semua); }
    logBaris_(tim, nama, nowStr_(), 'BUKA KUNCI hitungan ' + (dua ? 2 : 1));
  }
  return { ok: true, tim: tim, kunci: ringkasKunci_(k) };
}

// admin: siapa menghitung ulang (Tim) dan PIC hitungan 2
function actionPasangan_(p) {
  var info = bacaKunci_(), minta = p.pasangan || {}, pic = p.pic || {};
  Object.keys(minta).forEach(function (k) {
    var tim = parseTim_(k), oleh = parseTim_(minta[k]);
    info[tim].oleh2 = oleh;
  });
  Object.keys(pic).forEach(function (k) { info[parseTim_(k)].pic2 = namaPetugas_(pic[k]); });
  tulisKunci_(info);
  return actionHitung2Status_();
}

// ringkasan untuk admin
function actionHitung2Status_(p) {
  segarkanH2_(p && p.paksa === true);
  var r = ringkasTim2_(bacaKunci_(), bacaH2_());
  return { ok: true, tims: r.tims, part2: r.part2, item: r.item };
}
function ringkasTim2_(info, semua) {
  var rak1 = bacaRak_(), tims = [];
  for (var tim = 1; tim <= CFG.TIM_MAX; tim++) {
    var o = ringkasKunci_(info[tim]), milik = semua.filter(function (x) { return x.tim === tim; });
    o.tim = tim; o.rak2 = rakAda_(milik); o.bebas = milik.filter(function (x) { return !x.oleh; }).length;
    o.disubmit = milik.filter(function (x) { return x.subWaktu; }).length;
    o.rak1 = Object.keys(rak1[tim] || {}).length;
    o.selisih = milik.length;
    o.selesai = milik.filter(function (x) { return x.h2 !== null; }).length;
    tims.push(o);
  }
  return { tims: tims, part2: bacaPart2_(), item: ringkasItem2_(semua) };
}

// daftar hitung ulang untuk Tim penghitung, hanya yang sudah dibagikan admin ke Tim itu: TANPA QTY SISTEM dan tanpa hitungan 1
function actionHitung2_(p) {
  var tim = parseTim_(p.tim);
  if (!bacaPart2_().buka && p.admin !== true) return { ok: true, tim: tim, buka: false, sasaran: [] };
  segarkanH2_();
  var info = bacaKunci_(), semua = bacaH2_(), sasaran = [], lokasi = {};
  for (var s = 1; s <= CFG.TIM_MAX; s++) {
    var urut = {}, bagian = [];
    semua.forEach(function (x) {
      if (x.tim !== s) return;
      var k = kunciH2_(x.bin, x.item, x.temuan), n = urut[k] || 0; urut[k] = n + 1;   // urutan dihitung dari semua baris
      if (x.oleh === tim) bagian.push({ x: x, n: n });
    });
    if (!bagian.length) continue;
    var o = ringkasKunci_(info[s]), baris = bagian.map(function (b) { return b.x; });
    delete o.oleh;
    o.terkunci = true;                                           // tidak menunggu Tim: item masuk satu per satu
    o.tim = s; o.ver = datasetVer_(s); o.rows = []; o.rak = petaRak_(baris); o.oleh2 = tim; o.pic2 = '';
    if (disubmit2_(baris)) {
      o.terkunci2 = true; o.oleh3 = unik_(baris.map(function (x) { return x.subOleh; })).join(', ');
      o.waktu2 = baris.map(function (x) { return x.subWaktu; }).sort().pop();
    }
    bagian.forEach(function (b) {
      var r = { bin: b.x.bin, item: b.x.item, cat: b.x.cat, temuan: b.x.temuan, n: b.n, fisik: b.x.h2 };
      if (b.x.rakWaktu || b.x.subWaktu) r.kunci = true;
      o.rows.push(r); lokasi[norm_(b.x.item)] = [];
    });
    sasaran.push(o);
  }
  // semua lokasi item yang ada di tugas Tim ini, termasuk yang di Tim lain atau belum dibagikan (0): BIN, Tim, sudah dihitung ulang (tanpa angka)
  semua.forEach(function (x) { var q = lokasi[norm_(x.item)]; if (q) q.push([x.bin, x.oleh, x.h2 !== null ? 1 : 0]); });
  return { ok: true, tim: tim, buka: true, sasaran: sasaran, lokasi: lokasi };
}

function cekPenghitung2_(info, semua, tim, target) {
  if (!bagian2_(semua, tim, target).length) throw new Error('BUKAN_PASANGAN: TIM ' + tim + ' tidak punya tugas hitungan 2 dari data TIM ' + target + '. Tugasnya belum dibagikan, atau sudah ditarik admin.');
  return info[target];
}
// baris HITUNGAN 2 yang dimaksud kiriman (BIN + ITEM + temuan, urutan ke-n bila kembar)
function cariH2_(semua, target) {
  var peta = {};
  semua.forEach(function (x) { if (x.tim !== target) return; var k = kunciH2_(x.bin, x.item, x.temuan); (peta[k] = peta[k] || []).push(x); });
  return function (m) { var q = peta[kunciH2_(m.bin, m.item, m.temuan)]; return q ? q[parseInt(m.n, 10) || 0] : null; };
}

function actionHitung2Simpan_(p) {
  var tim = parseTim_(p.tim), target = parseTim_(p.target), nama = namaPetugas_(p.nama);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  var info = bacaKunci_(), semua = bacaH2_(), k = cekPenghitung2_(info, semua, tim, target);
  cekPart2_(p);
  if (k.waktu2 || disubmit2_(bagian2_(semua, tim, target))) throw new Error('TERKUNCI2: hitungan 2 TIM ' + target + ' sudah disubmit dan dikunci. Hanya admin yang bisa mengubah.');
  cekVer_(target, p);
  var rows = Array.isArray(p.rows) ? p.rows : [];
  if (rows.length > CFG.MAX_ROWS_PER_REQUEST) throw new Error('Terlalu banyak baris dalam satu kiriman (maks ' + CFG.MAX_ROWS_PER_REQUEST + ').');

  var cari = cariH2_(semua, target), now = nowStr_(), diubah = [], kena = [];
  var res = { ok: true, tim: tim, target: target, updated: 0, missing: [], invalid: [], rak: [], bukan: [] };
  rows.forEach(function (m) {
    m = m || {};
    var x = cari(m);
    if (!x) { res.missing.push({ bin: clean_(m.bin), item: clean_(m.item) }); return; }
    var kosong = m.fisik === null || m.fisik === undefined || m.fisik === '';
    var v = kosong ? null : toIntStrict_(m.fisik);
    if (!kosong && v === null) { res.invalid.push({ bin: x.bin, item: x.item, why: 'QTY harus bilangan bulat >= 0' }); return; }
    if (p.admin !== true && x.oleh !== tim) { res.bukan.push({ bin: x.bin, item: x.item, oleh: x.oleh }); return; }
    if (p.admin !== true && (x.rakWaktu || x.subWaktu)) {     // angka yang sama dibiarkan, perubahan ditolak
      if (x.h2 !== v) res.rak.push({ bin: x.bin, item: x.item, rak: rak_(x.bin) });
      return;
    }
    ubahAngka_(diubah, now, target, '2', x.bin, x.item, x.h2, kosong ? '' : v, nama, x.pic2);
    x.h2 = v; x.pic2 = kosong ? '' : nama; x.waktu = kosong ? '' : now;
    res.updated++; if (kena.indexOf(x) < 0) kena.push(x);
  });
  if (res.updated) { tulisIsiH2_(semua, kena); catatUbah_(diubah); logBaris_(target, nama, now, 'HITUNG 2 oleh TIM ' + tim + ': ' + res.updated + ' baris'); }
  return res;
}

function actionHitung2Kunci_(p) {
  var tim = parseTim_(p.tim), target = parseTim_(p.target), nama = namaPetugas_(p.nama);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  var info = bacaKunci_(), semua = bacaH2_(), k = cekPenghitung2_(info, semua, tim, target);
  cekPart2_(p);
  cekVer_(target, p);
  var bagian = bagian2_(semua, tim, target), oleh = k.oleh3, waktu = k.waktu2;
  if (!k.waktu2) {
    if (!bagian.length) throw new Error('Tidak ada baris hitungan 2 untuk TIM ' + target + '.');
    var belum = bagian.filter(function (x) { return !x.subWaktu; });
    var kosong = belum.filter(function (x) { return x.h2 === null; }).length;
    if (kosong) throw new Error('BELUM_LENGKAP: ' + kosong + ' baris belum diisi. Isi 0 bila barangnya tidak ada.');
    if (belum.length) {
      var now = nowStr_();
      belum.forEach(function (x) { x.subOleh = nama; x.subWaktu = now; });
      tulisH2_(semua);
      rekapKunci2_(info, target, semua);
      tulisKunci_(info);
      logBaris_(target, nama, now, 'SUBMIT & KUNCI hitungan 2 oleh TIM ' + tim + ': ' + belum.length + ' baris');
    }
    oleh = unik_(bagian.map(function (x) { return x.subOleh; })).join(', ');
    waktu = bagian.map(function (x) { return x.subWaktu; }).sort().pop();
  }
  var ringkas = ringkasKunci_(info[target]);
  ringkas.terkunci2 = true; ringkas.oleh3 = oleh; ringkas.waktu2 = waktu;
  return { ok: true, tim: tim, target: target, kunci: ringkas };
}

// admin: isi hitungan 2 satu Tim, atau semua Tim sekaligus beserta statusnya
function actionHitung2Rinci_(p) {
  segarkanH2_(p.paksa === true);
  var semua = bacaH2_();
  if (p.semua === true) {
    var tims = [];
    for (var t = 1; t <= CFG.TIM_MAX; t++) tims.push(rinciH2_(t, semua));
    var r = ringkasTim2_(bacaKunci_(), semua);
    return { ok: true, tims: tims, status: r.tims, part2: r.part2, item: r.item };
  }
  return Object.assign({ ok: true }, rinciH2_(parseTim_(p.tim), semua));
}
function rinciH2_(tim, semua) {
  var urut = {}, rows = [];
  semua.forEach(function (x) {
    if (x.tim !== tim) return;
    var k = kunciH2_(x.bin, x.item, x.temuan), n = urut[k] || 0; urut[k] = n + 1;
    rows.push({ bin: x.bin, item: x.item, cat: x.cat, temuan: x.temuan, n: n, sis: x.sis, h1: x.h1, h2: x.h2, pic2: x.pic2, waktu: x.waktu,
                oleh: x.oleh, kunci: !!(x.rakWaktu || x.subWaktu), rk: x.rakWaktu ? 1 : 0, sb: x.subWaktu ? 1 : 0 });
  });
  return { tim: tim, rows: rows };
}

// admin: bagikan baris-baris tertentu ke satu Tim (oleh = 0: ditarik, kembali belum dibagikan). Tiap baris menyebut Tim pemilik datanya.
// Angka yang sudah diisi tetap. Baris yang sudah dikunci atau disubmit tidak dipindah, buka dulu kuncinya.
function actionAturItem2_(p) {
  var nama = namaPetugas_(p.nama) || 'ADMIN', oleh = Number(p.oleh) === 0 ? 0 : parseTim_(p.oleh);
  var semua = bacaH2_(), cari = {}, per = {}, res = { ok: true, oleh: oleh, diubah: 0, terkunci: 0, missing: [] };
  (Array.isArray(p.rows) ? p.rows : []).forEach(function (m) {
    m = m || {};
    var tim = parseTim_(m.tim || p.tim);
    if (!cari[tim]) cari[tim] = cariH2_(semua, tim);
    var x = cari[tim](m);
    if (!x) { res.missing.push({ bin: clean_(m.bin), item: clean_(m.item) }); return; }
    if (x.oleh === oleh) return;
    if (x.rakWaktu || x.subWaktu) { res.terkunci++; return; }
    x.oleh = oleh;
    res.diubah++; per[tim] = (per[tim] || 0) + 1;
  });
  if (res.diubah) {
    tulisH2_(semua);
    var now = nowStr_();
    Object.keys(per).forEach(function (t) { logBaris_(Number(t), nama, now, (oleh ? 'BAGI' : 'TARIK') + ' TUGAS HITUNG 2: ' + per[t] + ' lokasi ' + (oleh ? 'dihitung ulang oleh TIM ' + oleh : 'kembali belum dibagikan')); });
  }
  return res;
}

function actionKoreksi2_(p) {
  var tim = parseTim_(p.tim), nama = namaPetugas_(p.nama) || 'ADMIN', now = nowStr_();
  var semua = bacaH2_(), cari = cariH2_(semua, tim), catat = [], diubah = [], res = { ok: true, tim: tim, updated: 0, missing: [], invalid: [] };
  (Array.isArray(p.rows) ? p.rows : []).forEach(function (m) {
    m = m || {};
    var x = cari(m);
    if (!x) { res.missing.push({ bin: clean_(m.bin), item: clean_(m.item) }); return; }
    var kosong = m.fisik === null || m.fisik === undefined || m.fisik === '';
    var v = kosong ? null : toIntStrict_(m.fisik);
    if (!kosong && v === null) { res.invalid.push({ bin: x.bin, item: x.item, why: 'QTY harus bilangan bulat >= 0' }); return; }
    if (x.h2 === v) return;
    catat.push([now, 'TIM ' + tim, x.bin, x.item, '2', x.h2 === null ? '' : x.h2, v === null ? '' : v, nama]);
    ubahAngka_(diubah, now, tim, '2', x.bin, x.item, x.h2, v === null ? '' : v, nama, x.pic2);
    if (x.h2 === null) { x.pic2 = nama; x.waktu = now; }
    x.h2 = v; res.updated++;
  });
  if (res.updated) { tulisH2_(semua); catatKoreksi_(catat); catatUbah_(diubah); }
  return res;
}

/* ===================================================================
   PASSWORD TIM  (tab PASS TIM)  dan  KUNCI PER RAK  (tab KUNCI RAK)
   =================================================================== */
function passTim_(tim) {
  var baris = bacaTabel_(CFG.PASS_SHEET, 2);
  for (var i = 0; i < baris.length; i++) {
    if (parseInt(clean_(baris[i][0]).replace(/\D/g, ''), 10) === tim) return String(baris[i][1]).trim();
  }
  return '';
}
// penanda password yang berlaku (bukan passwordnya): berubah bila password di tab diganti
function capPass_(tim, pass) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(tim + '|' + pass.toUpperCase(), CFG.TOKEN, Utilities.Charset.UTF_8)).slice(0, 16);
}
function actionMasukTim_(p) {
  var tim = parseTim_(p.tim), pass = passTim_(tim);
  if (!pass) throw new Error('Password TIM ' + tim + ' belum diisi di tab ' + CFG.PASS_SHEET + '.');
  if (String(p.pass == null ? '' : p.pass).trim().toUpperCase() !== pass.toUpperCase()) return { ok: false, salah: true, error: 'Password TIM ' + tim + ' salah.' };
  return { ok: true, tim: tim, cap: capPass_(tim, pass) };
}

var RAK_HEAD = ['TIM', 'RAK', 'DIKUNCI OLEH', 'WAKTU KUNCI'];
// rak = huruf dan nomor di depan kode BIN: E1.5 -> E1, B1.L -> B1, LP1.2 -> LP1
function rak_(bin) { var m = /^[A-Z]+\d*/.exec(norm_(bin)); return m ? m[0] : 'LAIN'; }
// kunci yang berlaku untuk satu BIN; kunci huruf saja dari versi 1.7 (mis. E) tetap mencakup semua rak E
function kunciRakBin_(milik, bin) { var r = rak_(bin); return milik[r] || milik[r.replace(/\d+$/, '')] || null; }
function bacaRak_(tab) {
  var out = {};
  bacaTabel_(tab || CFG.RAK_SHEET, RAK_HEAD.length).forEach(function (b) {
    var tim = parseInt(clean_(b[0]).replace(/\D/g, ''), 10), rak = norm_(b[1]);
    if (!(tim >= 1 && tim <= CFG.TIM_MAX) || !rak) return;
    (out[tim] = out[tim] || {})[rak] = { oleh: clean_(b[2]), waktu: clean_(b[3]) };
  });
  return out;
}
function tulisRak_(semua, tab) {
  var baris = [];
  for (var t = 1; t <= CFG.TIM_MAX; t++) Object.keys(semua[t] || {}).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); }).forEach(function (r) {
    baris.push(['TIM ' + t, r, semua[t][r].oleh, semua[t][r].waktu]);
  });
  tulisTabel_(tab || CFG.RAK_SHEET, RAK_HEAD, baris, RAK_HEAD.length);
}
function actionKunciRak_(p) {
  var tim = parseTim_(p.tim), nama = namaPetugas_(p.nama), rak = norm_(p.rak);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  cekVer_(tim, p);
  var semua = bacaRak_(), milik = semua[tim] || {};
  if (!milik[rak]) {
    var bin = readCol_(openTab_(tim, false), 'BIN', true);
    if (!bin.some(function (b) { return clean_(b) && rak_(b) === rak; })) throw new Error('TIM ' + tim + ' tidak punya rak ' + rak + '.');
    milik[rak] = { oleh: nama, waktu: nowStr_() };
    semua[tim] = milik;
    tulisRak_(semua);
    logBaris_(tim, nama, milik[rak].waktu, 'KUNCI RAK ' + rak);
  }
  return { ok: true, tim: tim, rak: milik };
}
/* ---------- Hitungan 2: dibuka admin, kunci per rak sendiri ---------- */
var P2_HEAD = ['STATUS', 'OLEH', 'WAKTU'];
// bawaan tertutup, sampai admin membukanya
function bacaPart2_() {
  var b = bacaTabel_(CFG.P2_SHEET, P2_HEAD.length)[0];
  return { buka: !!b && /^BUKA/i.test(clean_(b[0])), oleh: b ? clean_(b[1]) : '', waktu: b ? clean_(b[2]) : '' };
}
function actionPart2Status_() {
  var s = bacaPart2_();
  return { ok: true, buka: s.buka, oleh: s.oleh, waktu: s.waktu };
}
function actionPart2Atur_(p) {
  var buka = p.buka === true, nama = namaPetugas_(p.nama) || 'ADMIN';
  tulisTabel_(CFG.P2_SHEET, P2_HEAD, [[buka ? 'BUKA' : 'TUTUP', nama, nowStr_()]], P2_HEAD.length);
  return actionPart2Status_();
}
function cekPart2_(p) {
  if (!(p && p.admin === true) && !bacaPart2_().buka) throw new Error('H2_DITUTUP: Hitungan 2 belum dibuka admin.');
}
// PIC Tim penghitung mengunci satu rak Part 2; semua baris rak itu harus sudah terisi
function actionKunciRak2_(p) {
  var tim = parseTim_(p.tim), target = parseTim_(p.target), nama = namaPetugas_(p.nama), rak = norm_(p.rak);
  if (!nama) throw new Error('Nama petugas wajib diisi.');
  var info = bacaKunci_(), semua = bacaH2_(), k = cekPenghitung2_(info, semua, tim, target);
  cekPart2_(p);
  var bagian = bagian2_(semua, tim, target);
  if (k.waktu2 || disubmit2_(bagian)) throw new Error('TERKUNCI2: hitungan 2 TIM ' + target + ' sudah disubmit dan dikunci.');
  cekVer_(target, p);
  var diRak = bagian.filter(function (x) { return rak_(x.bin) === rak; });
  if (!diRak.length) throw new Error('Tidak ada baris hitungan 2 di rak ' + rak + ' milik TIM ' + target + '.');
  var belum = diRak.filter(function (x) { return !x.rakWaktu; });
  if (belum.length) {
    var kosong = belum.filter(function (x) { return x.h2 === null; }).length;
    if (kosong) throw new Error('BELUM_LENGKAP: ' + kosong + ' baris di rak ' + rak + ' belum diisi. Isi 0 bila barangnya tidak ada.');
    var now = nowStr_();
    belum.forEach(function (x) { x.rakOleh = nama; x.rakWaktu = now; });
    tulisH2_(semua); tulisRak2_(semua);
    logBaris_(target, nama, now, 'KUNCI RAK ' + rak + ' (hitungan 2, TIM ' + tim + ')');
  }
  return { ok: true, tim: tim, target: target, rak: petaRak_(bagian) };
}
function actionBukaRak2_(p) {
  var target = parseTim_(p.target), nama = namaPetugas_(p.nama) || 'ADMIN', rak = norm_(p.rak);
  var semua = bacaH2_(), milik = semua.filter(function (x) { return x.tim === target; });
  var kena = milik.filter(function (x) { return rak_(x.bin) === rak && x.rakWaktu; });
  if (kena.length) {
    kena.forEach(function (x) { x.rakOleh = ''; x.rakWaktu = ''; });
    tulisH2_(semua); tulisRak2_(semua);
    logBaris_(target, nama, nowStr_(), 'BUKA KUNCI RAK ' + rak + ' (hitungan 2)');
  }
  return { ok: true, target: target, rak: rakAda_(milik) };
}

function actionBukaRak_(p) {
  var tim = parseTim_(p.tim), nama = namaPetugas_(p.nama) || 'ADMIN', rak = norm_(p.rak);
  var semua = bacaRak_(), milik = semua[tim] || {};
  if (milik[rak]) {
    delete milik[rak];
    semua[tim] = milik;
    tulisRak_(semua);
    logBaris_(tim, nama, nowStr_(), 'BUKA KUNCI RAK ' + rak);
  }
  return { ok: true, tim: tim, rak: milik };
}

/* ===================================================================
   AKSI: OPER BIN  (pindahkan BIN dari satu Tim ke Tim lain, dari menu admin)
   =================================================================== */
var OPER_HEAD = ['WAKTU', 'DARI', 'KE', 'BIN', 'BARIS', 'TERISI', 'OLEH', 'VERSI DATASET ASAL'];
function bacaOper_() {
  return bacaTabel_(CFG.OPER_SHEET, OPER_HEAD.length).map(function (r) {
    return { waktu: clean_(r[0]), dari: parseInt(clean_(r[1]).replace(/\D/g, ''), 10) || 0, ke: parseInt(clean_(r[2]).replace(/\D/g, ''), 10) || 0,
             bin: norm_(r[3]), baris: toInt_(r[4]) || 0, terisi: toInt_(r[5]) || 0, oleh: clean_(r[6]), ver: clean_(r[7]) };
  }).filter(function (x) { return x.bin && x.dari && x.ke; });
}
// BIN yang pernah dipindahkan dari Tim ini dan sekarang tidak ada di tabnya: { BIN: { ke } }
// Catatan lama tidak berlaku lagi begitu dataset Tim asal diganti atau dihapus.
function dioperDari_(tim, binDiTab) {
  var catatan = bacaOper_(), out = {};
  if (!catatan.length) return out;
  var ada = {}, akhir = {}, ver = datasetVer_(tim);
  binDiTab.forEach(function (b) { ada[norm_(b)] = true; });
  catatan.forEach(function (o) { akhir[o.bin] = o.ke; });
  catatan.forEach(function (o) { if (o.dari === tim && o.ver === ver && !ada[o.bin]) out[o.bin] = { ke: akhir[o.bin] }; });
  return out;
}
function actionOperRiwayat_() {
  var semua = bacaOper_();
  return { ok: true, total: semua.length, rows: semua.reverse().slice(0, 500) };
}
function actionOperBin_(p) {
  var dari = parseTim_(p.dari), ke = parseTim_(p.ke), nama = namaPetugas_(p.nama) || 'ADMIN';
  if (dari === ke) throw new Error('Tim asal dan Tim tujuan sama.');
  var minta = {}, daftar = (Array.isArray(p.bins) ? p.bins : []).map(norm_).filter(Boolean);
  daftar.forEach(function (b) { minta[b] = true; });
  if (!daftar.length) throw new Error('Pilih BIN yang akan dipindahkan.');
  var info = bacaKunci_(), rak = bacaRak_();
  [dari, ke].forEach(function (t) {
    if (info[t].waktu) throw new Error('TERKUNCI: TIM ' + t + ' sudah Submit & kunci hitungan 1. Buka kuncinya dulu di menu Hitungan 2.');
    daftar.forEach(function (b) { if (kunciRakBin_(rak[t] || {}, b)) throw new Error('TERKUNCI: rak ' + rak_(b) + ' TIM ' + t + ' sedang dikunci. Buka dulu di menu Riwayat.'); });
  });

  var asal = openTab_(dari, true), tujuan = siapkanTab_(ke);
  var bin = readCol_(asal, 'BIN', true), ambil = [], i;
  for (i = 0; i < asal.n; i++) if (minta[norm_(bin[i])]) ambil.push(i);
  if (!ambil.length) throw new Error('BIN itu tidak ada lagi di tab TIM ' + dari + '. Muat ulang dulu.');
  var h2 = bacaH2_().filter(function (x) { return x.tim === dari && x.h2 !== null && minta[norm_(x.bin)]; });
  if (h2.length) throw new Error('BIN ' + unik_(h2.map(function (x) { return norm_(x.bin); })).join(', ') + ' sudah punya hasil hitungan 2, jadi tidak bisa dipindah.');

  // tambahkan di bawah data Tim tujuan, kolom dicocokkan lewat judulnya
  var bT = readCol_(tujuan, 'BIN', true), iT = readCol_(tujuan, 'ITEM', true), last = -1;
  for (i = 0; i < tujuan.n; i++) if (clean_(bT[i]) || clean_(iT[i])) last = i;
  var start = tujuan.first + last + 1, cnt = ambil.length, perlu = start + cnt - 1;
  if (tujuan.sheet.getMaxRows() < perlu) tujuan.sheet.insertRowsAfter(tujuan.sheet.getMaxRows(), perlu - tujuan.sheet.getMaxRows());
  var lebar = asal.sheet.getLastColumn(), judul = asal.sheet.getRange(CFG.HEADER_ROW, 1, 1, lebar).getDisplayValues()[0];
  var judulT = tujuan.sheet.getRange(CFG.HEADER_ROW, 1, 1, tujuan.sheet.getLastColumn()).getDisplayValues()[0].map(norm_);
  var kunciKolom = {};
  Object.keys(asal.col).forEach(function (k) { kunciKolom[asal.col[k]] = k; });
  // semua kolom dibaca sekali di awal: membaca di sela menulis memaksa Google menyimpan dulu tiap kolom, itu yang membuatnya lama
  var blok = asal.sheet.getRange(asal.first, 1, asal.n, lebar);
  var nilai = blok.getValues(), tampil = blok.getDisplayValues(), rumus = blok.getFormulas();
  for (var c = 1; c <= lebar; c++) {
    var k = kunciKolom[c], h = norm_(judul[c - 1]);
    if (k === 'SEL') continue;                                  // rumus SELISIH dibuat ulang
    var cT = k ? tujuan.col[k] : h ? judulT.indexOf(h) + 1 : 0;
    if (!cT) {
      if (!h) continue;
      cT = tujuan.sheet.getLastColumn() + 1;
      tujuan.sheet.getRange(CFG.HEADER_ROW, cT).setValue(judul[c - 1]).setFontWeight('bold');
    }
    var angka = k === 'SIS' || k === 'FISIK';
    // rumus hitung tangan (=12+5) ikut; rumus yang merujuk sel lain disalin angkanya saja, karena barisnya berpindah
    var out = ambil.map(function (j) {
      if (!angka) return [tampil[j][c - 1]];
      return [/^=[\d\s+\-*\/().,]+$/.test(rumus[j][c - 1]) ? rumus[j][c - 1] : nilai[j][c - 1]];
    });
    var sasaran = tujuan.sheet.getRange(start, cT, cnt, 1);
    if (!angka) sasaran.setNumberFormat('@');
    sasaran.setValues(out);
  }
  if (tujuan.col.SEL) tujuan.sheet.getRange(start, tujuan.col.SEL, cnt, 1).setValues(ambil.map(function (j, n) { return [selFormula_(tujuan, start + n)]; }));

  var per = {}, urut = [];
  ambil.forEach(function (j) {
    var b = norm_(bin[j]);
    if (!per[b]) { per[b] = { n: 0, isi: 0 }; urut.push(b); }
    per[b].n++; if (clean_(tampil[j][asal.col.FISIK - 1]) !== '') per[b].isi++;
  });
  SpreadsheetApp.flush();                                       // salinan di tujuan tersimpan dulu, baru asalnya dihapus

  // hapus dari Tim asal per potongan berurutan, dari bawah
  if (asal.sheet.getMaxRows() - ambil.length < CFG.HEADER_ROW + 1) asal.sheet.insertRowsAfter(asal.sheet.getMaxRows(), 1);
  for (var j = ambil.length - 1; j >= 0; j--) {
    var ujung = j;
    while (j > 0 && ambil[j - 1] === ambil[j] - 1) j--;
    asal.sheet.deleteRows(asal.first + ambil[j], ujung - j + 1);
  }

  var now = nowStr_(), book = ss_(), sh = book.getSheetByName(CFG.OPER_SHEET), terisi = 0;
  if (!sh) { sh = book.insertSheet(CFG.OPER_SHEET); sh.setFrozenRows(1); sh.getRange(1, 1, 1, OPER_HEAD.length).setValues([OPER_HEAD]).setFontWeight('bold'); }
  var ver = datasetVer_(dari);
  var catat = urut.map(function (b) { terisi += per[b].isi; return [now, 'TIM ' + dari, 'TIM ' + ke, b, per[b].n, per[b].isi, nama, ver]; });
  var mulai = sh.getLastRow() + 1, habis = mulai + catat.length - 1;
  if (sh.getMaxRows() < habis) sh.insertRowsAfter(sh.getMaxRows(), habis - sh.getMaxRows());
  sh.getRange(mulai, 1, catat.length, 4).setNumberFormat('@');
  sh.getRange(mulai, 7, catat.length, 2).setNumberFormat('@');
  sh.getRange(mulai, 1, catat.length, OPER_HEAD.length).setValues(catat);
  logBaris_(dari, nama, now, 'OPER BIN ke TIM ' + ke + ': ' + urut.join(', ') + ' (' + cnt + ' baris)');
  return { ok: true, dari: dari, ke: ke, bin: urut.length, baris: cnt, terisi: terisi };
}

/* ===================================================================
   AKSI: MASTER ITEM, PEMBAGIAN, QTY SISTEM
   =================================================================== */
function bacaTabel_(nama, lebar) {
  var sh = ss_().getSheetByName(nama);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, lebar).getDisplayValues();
}

// ganti isi tab dengan judul + baris; kolomTeks = jumlah kolom kiri yang disimpan sebagai teks
function tulisTabel_(nama, judul, baris, kolomTeks) {
  var book = ss_(), sh = book.getSheetByName(nama);
  if (!sh) { sh = book.insertSheet(nama); sh.setFrozenRows(1); }
  var lebar = judul.length, lama = sh.getLastRow(), tinggi = baris.length + 1;
  if (sh.getMaxRows() < tinggi) sh.insertRowsAfter(sh.getMaxRows(), tinggi - sh.getMaxRows());
  if (lama > 1) sh.getRange(2, 1, lama - 1, lebar).clearContent();
  sh.getRange(1, 1, 1, lebar).setValues([judul]).setFontWeight('bold');
  if (baris.length) {
    sh.getRange(2, 1, baris.length, kolomTeks).setNumberFormat('@');
    sh.getRange(2, 1, baris.length, lebar).setValues(baris);
  }
  return sh;
}

// nama yang aman ditulis ke sel (tidak dibaca sebagai rumus)
function namaAman_(v) { var s = norm_(v); return s.charAt(0) === '=' ? '' : s; }

function actionMaster_() {
  var item = bacaTabel_(CFG.MASTER_SHEET, 3)
    .map(function (r) { return [norm_(r[0]), norm_(r[1]), norm_(r[2])]; })
    .filter(function (r) { return r[0] && (r[1] || r[2]); });
  var bagi = {};
  bacaTabel_(CFG.BAGI_SHEET, 2).forEach(function (r) {
    var t = parseInt(clean_(r[0]).replace(/\D/g, ''), 10), s = clean_(r[1]);
    if (t >= 1 && t <= CFG.TIM_MAX && s) bagi[t] = s;
  });
  return { ok: true, item: item, bagi: bagi };
}

function actionMasterSimpan_(p) {
  var nama = clean_(p.nama) || 'APP', now = nowStr_(), masuk = Array.isArray(p.item) ? p.item : [], jumlah = 0;
  if (masuk.length > 10000) throw new Error('Terlalu banyak baris master (maks 10000).');
  if (masuk.length) {
    var urut = [], peta = {};
    var taruh = function (lama, baru, cat, waktu) { var k = '~' + lama; if (!peta[k]) urut.push(k); peta[k] = [lama, baru, cat, waktu]; };
    bacaTabel_(CFG.MASTER_SHEET, 4).forEach(function (r) { var l = norm_(r[0]); if (l) taruh(l, norm_(r[1]), norm_(r[2]), clean_(r[3])); });
    masuk.forEach(function (x) {
      var lama = namaAman_(x && x[0]), baru = namaAman_(x && x[1]), cat = namaAman_(x && x[2]);
      if (baru === lama) baru = '';
      if (!lama || (!baru && !cat)) return;
      urut.forEach(function (k) {                 // A -> B yang lama ikut jadi A -> C bila sekarang B -> C
        var m = peta[k];
        if (m[1] !== lama) return;
        if (baru) m[1] = baru;
        if (cat) m[2] = cat;
        m[3] = now;
      });
      taruh(lama, baru, cat, now); jumlah++;
    });
    var hasil = urut.map(function (k) { var m = peta[k]; if (m[1] === m[0]) m[1] = ''; return m; })
      .filter(function (m) { return m[1] || m[2]; })
      .sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    tulisTabel_(CFG.MASTER_SHEET, ['NAMA LAMA', 'NAMA BARU', 'CATEGORY BARU', 'DIUBAH'], hasil, 4);
    logBaris_(0, nama, now, 'MASTER ITEM: ' + jumlah + ' isian disimpan, total ' + hasil.length);
  }
  if (p.bagi) {
    var bagi = [];
    for (var t = 1; t <= CFG.TIM_MAX; t++) bagi.push(['TIM ' + t, namaAman_(p.bagi[t])]);
    tulisTabel_(CFG.BAGI_SHEET, ['TIM', 'ITEM SO'], bagi, 2);
  }
  var kini = actionMaster_();
  return { ok: true, disimpan: jumlah, total: kini.item.length, item: kini.item, bagi: kini.bagi };
}

function actionStok_() {
  var sh = ss_().getSheetByName(CFG.STOK_SHEET);
  if (!sh || sh.getLastRow() < 2) return { ok: true, rows: [], file: '', waktu: '' };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues(), rows = [];
  for (var i = 0; i < v.length; i++) {
    var n = norm_(v[i][0]);
    if (n) rows.push([n, norm_(v[i][1]), toInt_(v[i][2]) || 0]);
  }
  var info = sh.getRange(1, 6, 2, 1).getDisplayValues();
  return { ok: true, rows: rows, file: clean_(info[0][0]), waktu: clean_(info[1][0]) };
}

function actionStokSimpan_(p) {
  var nama = clean_(p.nama) || 'APP', now = nowStr_(), masuk = Array.isArray(p.rows) ? p.rows : [];
  if (!masuk.length) throw new Error('Tidak ada baris QTY SISTEM.');
  if (masuk.length > 30000) throw new Error('Terlalu banyak baris (maks 30000).');
  var peta = {}, hasil = [];
  masuk.forEach(function (x) {
    var n = namaAman_(x && x[0]), q = toInt_(x && x[2]);
    if (!n || q === null) return;
    var m = peta['~' + n];
    if (m) { m[2] += q; return; }
    m = peta['~' + n] = [n, namaAman_(x[1]), q];
    hasil.push(m);
  });
  if (!hasil.length) throw new Error('Tidak ada baris QTY SISTEM yang bisa dibaca.');
  var sh = tulisTabel_(CFG.STOK_SHEET, ['ITEM', 'CATEGORY', 'QTY SISTEM'], hasil, 2);
  sh.getRange(1, 6, 2, 1).setNumberFormat('@');
  sh.getRange(1, 5, 2, 2).setValues([['FILE', namaAman_(p.file)], ['DIUPLOAD', now]]);
  var moka = {};
  hasil.forEach(function (m) { moka['~' + norm_(m[0])] = true; });
  var ditandai = tandaiMoka_(moka);
  logBaris_(0, nama, now, 'QTY SISTEM: ' + hasil.length + ' item dari ' + clean_(p.file) + '; STATUS diubah di ' + ditandai + ' baris');
  return { ok: true, ditulis: hasil.length, waktu: now, ditandai: ditandai };
}

/* ---------- keterangan bebas per item ----------
   Tab KETERANGAN ITEM, satu baris per item. Terpisah dari QTY SISTEM supaya tidak hilang saat file baru diupload. */
var KET_HEAD = ['ITEM', 'KETERANGAN', 'DIUBAH', 'OLEH'];
function bacaKet_() {
  return bacaTabel_(CFG.KET_SHEET, KET_HEAD.length).map(function (b) {
    return [norm_(b[0]), String(b[1]).replace(/^'(?=[=+\-@'])/, '').trim(), b[2], b[3]];
  }).filter(function (b) { return b[0] && b[1]; });
}
// rows: [[item, keterangan], ...]; keterangan kosong = dihapus. Item lain tidak disentuh.
function actionKetSimpan_(p) {
  var masuk = Array.isArray(p.rows) ? p.rows : [], now = nowStr_(), nama = namaPetugas_(p.nama) || 'ADMIN';
  if (!masuk.length) throw new Error('Tidak ada keterangan yang dikirim.');
  if (masuk.length > 500) throw new Error('Terlalu banyak baris (maks 500).');
  var isi = bacaKet_(), letak = {}, n = 0;
  isi.forEach(function (b, i) { letak['~' + b[0]] = i; });
  masuk.forEach(function (x) {
    var item = namaAman_(x && x[0]), teks = clean_(x && x[1]).replace(/\s+/g, ' ').slice(0, 300), i;
    if (!item) return;
    i = letak['~' + item];
    if (i === undefined) { if (!teks) return; i = letak['~' + item] = isi.length; isi.push([item, '', '', '']); }
    if (isi[i][1] === teks) return;
    isi[i] = [item, teks, now, nama]; n++;
  });
  if (n) tulisTabel_(CFG.KET_SHEET, KET_HEAD, isi.filter(function (b) { return b[1]; }).map(function (b) {
    return [b[0], /^[=+\-@']/.test(b[1]) ? "'" + b[1] : b[1], b[2], b[3]];        // tanda ' di depan: Sheets membacanya sebagai teks, bukan rumus
  }), KET_HEAD.length);
  return { ok: true, disimpan: n };
}

/* daftar nama item di MOKA = kolom ITEM tab QTY SISTEM; null bila belum pernah diupload */
function moka_() {
  var sh = ss_().getSheetByName(CFG.STOK_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), ada = {}, n = 0;
  for (var i = 0; i < v.length; i++) { var k = norm_(v[i][0]); if (k) { ada['~' + k] = true; n++; } }
  return n ? ada : null;
}

function statusItem_(moka, item) {
  return moka && !moka['~' + norm_(item)] ? CFG.STATUS_NOMOKA : CFG.STATUS_EXISTING;
}

// kolom STATUS tiap tab TIM mengikuti daftar MOKA: EXISTING <-> NO MOKA. Barang temuan tidak disentuh.
function tandaiMoka_(moka) {
  var n = 0;
  for (var tim = 1; tim <= CFG.TIM_MAX; tim++) {
    if (!findTab_(tim)) continue;
    var t = openTab_(tim, false);
    if (!t.col.STATUS || t.n < 1) continue;
    var item = readCol_(t, 'ITEM', true), sta = readCells_(t, 'STATUS'), ubah = 0;
    for (var i = 0; i < t.n; i++) {
      if (!clean_(item[i]) || /TEMUAN/i.test(String(sta[i]))) continue;
      var s = statusItem_(moka, item[i]);
      if (sta[i] !== s) { sta[i] = s; ubah++; }
    }
    if (ubah) writeCells_(t, 'STATUS', sta, 0, t.n - 1);
    n += ubah;
  }
  return n;
}

/* ===================================================================
   PEMBANTU: SHEET, KOLOM, BACA/TULIS
   =================================================================== */
function ss_() {
  if (CFG.SPREADSHEET_ID) return SpreadsheetApp.openById(CFG.SPREADSHEET_ID);
  var s = SpreadsheetApp.getActiveSpreadsheet();
  if (!s) throw new Error('Spreadsheet tidak ditemukan. Isi CFG.SPREADSHEET_ID di script.');
  return s;
}

function parseTim_(v) {
  var n = parseInt(String(v == null ? '' : v).replace(/\D/g, ''), 10);
  if (!n || n < 1 || n > CFG.TIM_MAX) throw new Error('TIM harus 1 sampai ' + CFG.TIM_MAX + '.');
  return n;
}

function findTab_(tim) {
  var want = norm_(CFG.TAB_PREFIX).replace(/\s/g, '') + tim, all = ss_().getSheets();
  for (var i = 0; i < all.length; i++) if (norm_(all[i].getName()).replace(/\s/g, '') === want) return all[i];
  return null;
}

function mapCols_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var head = sheet.getRange(CFG.HEADER_ROW, 1, 1, lastCol).getDisplayValues()[0].map(norm_), col = {};
  Object.keys(HEADERS).forEach(function (k) {
    for (var i = 0; i < head.length; i++) if (HEADERS[k].indexOf(head[i]) >= 0) { col[k] = i + 1; break; }
  });
  return col;
}

function openTab_(tim, addHelpers) {
  var sheet = findTab_(tim);
  if (!sheet) throw new Error('Tab "' + CFG.TAB_PREFIX + tim + '" tidak ditemukan di spreadsheet. Jalankan fungsi setup.');
  var col = mapCols_(sheet), miss = [];
  ['BIN', 'ITEM', 'FISIK'].forEach(function (k) { if (!col[k]) miss.push(LABEL[k]); });
  if (miss.length) throw new Error('Tab "' + sheet.getName() + '": kolom ' + miss.join(', ') + ' tidak ada di baris ' + CFG.HEADER_ROW + '.');
  if (addHelpers) col = ensureHelpers_(sheet, col);
  return { sheet: sheet, col: col, first: CFG.HEADER_ROW + 1, n: Math.max(0, sheet.getLastRow() - CFG.HEADER_ROW) };
}

function ensureHelpers_(sheet, col) {
  var names = { NAMA: 'NAMA', WAKTU: 'WAKTU', ID: 'ID APP' };
  ['NAMA', 'WAKTU', 'ID'].forEach(function (k) {
    if (col[k]) return;
    var c = sheet.getLastColumn() + 1;
    sheet.getRange(CFG.HEADER_ROW, c).setValue(names[k]).setFontWeight('bold');
    sheet.getRange(CFG.HEADER_ROW + 1, c, Math.max(sheet.getMaxRows() - CFG.HEADER_ROW, 1), 1).setNumberFormat('@');
    col[k] = c;
  });
  return col;
}

function blanks_(n) { var a = []; for (var i = 0; i < n; i++) a.push(''); return a; }

// isi tab dibaca sekaligus (nilai, tampilan, rumus), supaya antrean simpan tidak lama ditahan. Dipakai sebelum ada yang ditulis
function muatBlok_(t, rumus) {
  if (t.n < 1) return t;
  var lebar = 1; Object.keys(t.col).forEach(function (k) { lebar = Math.max(lebar, t.col[k]); });
  var rg = t.sheet.getRange(t.first, 1, t.n, lebar);
  t.blok = { v: rg.getValues(), d: rg.getDisplayValues(), f: rumus ? rg.getFormulas() : null };
  return t;
}
function kolomBlok_(m, c) { return m.map(function (b) { return b[c - 1]; }); }

function readCol_(t, k, display) {
  if (!t.col[k] || t.n < 1) return blanks_(t.n);
  if (t.blok) return kolomBlok_(display ? t.blok.d : t.blok.v, t.col[k]);
  var rg = t.sheet.getRange(t.first, t.col[k], t.n, 1), v = display ? rg.getDisplayValues() : rg.getValues(), out = [];
  for (var i = 0; i < v.length; i++) out.push(v[i][0]);
  return out;
}

// nilai sel; kalau selnya rumus, yang diambil teks rumusnya (supaya rumus tidak hilang saat ditulis balik)
function readCells_(t, k) {
  if (!t.col[k] || t.n < 1) return blanks_(t.n);
  if (t.blok && t.blok.f) { var rumus = kolomBlok_(t.blok.f, t.col[k]); return kolomBlok_(t.blok.v, t.col[k]).map(function (x, i) { return rumus[i] || x; }); }
  var rg = t.sheet.getRange(t.first, t.col[k], t.n, 1), v = rg.getValues(), f = rg.getFormulas(), out = [];
  for (var i = 0; i < v.length; i++) out.push(f[i][0] ? f[i][0] : v[i][0]);
  return out;
}

function writeCells_(t, k, cells, i0, i1) {
  if (!t.col[k] || i0 > i1) return;
  var out = [];
  for (var i = i0; i <= i1; i++) out.push([cells[i]]);
  t.sheet.getRange(t.first + i0, t.col[k], i1 - i0 + 1, 1).setValues(out);
}

function putText_(t, k, row, val) {
  var rg = t.sheet.getRange(row, t.col[k]); rg.setNumberFormat('@'); rg.setValue(val);
}

function colLetter_(c) {
  var s = '';
  while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
  return s;
}

function selFormula_(t, row) {
  var E = colLetter_(t.col.FISIK) + row;
  if (t.col.SIS) { var D = colLetter_(t.col.SIS) + row; return '=IF(' + E + '="","",' + E + '-' + D + ')'; }
  return '=IF(' + E + '="","",' + E + ')';
}

/* ===================================================================
   PEMBANTU: TEKS & ANGKA
   =================================================================== */
function clean_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function norm_(s) { return clean_(s).toUpperCase(); }

// angka dari sel sheet (angka asli atau teks); selain itu null
function toInt_(v) {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  var s = clean_(v);
  if (s === '') return null;
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?\d+$/.test(s) ? parseInt(s, 10) : null;
}

// angka dari aplikasi: bilangan bulat >= 0, selain itu null
function toIntStrict_(v) {
  if (typeof v === 'number') return (isFinite(v) && v >= 0 && Math.floor(v) === v) ? v : null;
  var s = clean_(v);
  return /^\d+$/.test(s) ? parseInt(s, 10) : null;
}

function statusOf_(s) {
  var t = clean_(s);
  if (!t) return '';
  return /TEMUAN/i.test(t) ? CFG.STATUS_TEMUAN : CFG.STATUS_EXISTING;
}

function nowStr_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'); }

function tsStr_(ts, fallback) {
  var m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?/.exec(clean_(ts));
  return m ? (m[1] + ' ' + m[2] + (m[3] || ':00')) : fallback;
}

/* ===================================================================
   MENU DI GOOGLE SHEET + SETUP
   =================================================================== */
function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('GRAND SO DC 2026')
      .addItem('Siapkan sheet (setup)', 'setup')
      .addItem('Cek progres semua TIM', 'menuProgres')
      .addItem('Tampilkan URL web app', 'menuUrl')
      .addToUi();
  } catch (e) { }
}

function setup() {
  var book = ss_(), msg = [], tim;
  for (tim = 1; tim <= CFG.TIM_MAX; tim++) {
    var sh = findTab_(tim);
    if (!sh) {
      sh = book.insertSheet(CFG.TAB_PREFIX + tim);
      sh.getRange(1, 1, 1, NEW_TAB_HEAD.length).setValues([NEW_TAB_HEAD]).setFontWeight('bold');
      sh.setFrozenRows(1);
      [1, 2, 3, 7, 8, 9, 10].forEach(function (c) { sh.getRange(2, c, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('@'); });
      msg.push('Tab dibuat: ' + sh.getName());
    } else {
      var col = mapCols_(sh), miss = [];
      ['BIN', 'ITEM', 'FISIK'].forEach(function (k) { if (!col[k]) miss.push(LABEL[k]); });
      if (miss.length) { msg.push('PERIKSA tab "' + sh.getName() + '": kolom ' + miss.join(', ') + ' tidak ditemukan di baris 1'); continue; }
      var before = JSON.stringify(col); ensureHelpers_(sh, col);
      msg.push('Tab ' + sh.getName() + (before === JSON.stringify(col) ? ': sudah siap' : ': kolom bantu NAMA/WAKTU/ID APP ditambahkan'));
    }
  }
  if (CFG.PETUGAS_SHEET && !book.getSheetByName(CFG.PETUGAS_SHEET)) {
    var pt = book.insertSheet(CFG.PETUGAS_SHEET); pt.getRange(1, 1, 1, 2).setValues([['NAMA PETUGAS', 'TIM']]).setFontWeight('bold'); pt.setFrozenRows(1); msg.push('Tab dibuat: ' + CFG.PETUGAS_SHEET + ' (kolom A nama petugas, kolom B TIM)');
  }
  if (CFG.LOG_SHEET && !book.getSheetByName(CFG.LOG_SHEET)) {
    var lg = book.insertSheet(CFG.LOG_SHEET);
    lg.getRange(1, 1, 1, 9).setValues([['WAKTU', 'TIM', 'PETUGAS', 'DIPERBARUI', 'TEMUAN BARU', 'TEMUAN DIUBAH', 'TIDAK DITEMUKAN', 'BEDA DENGAN SEBELUMNYA', 'TEMUAN DIHAPUS']]).setFontWeight('bold'); lg.setFrozenRows(1);
    msg.push('Tab dibuat: ' + CFG.LOG_SHEET);
  }
  if (CFG.TOKEN === DEFAULT_TOKEN) msg.push('\nPENTING: CFG.TOKEN belum diganti. Ganti dulu sebelum Deploy.');
  showMsg_('Setup GRAND SO DC 2026', msg.join('\n'));
  return msg;
}

function menuProgres() {
  var r = actionStatus_(), lines = r.tims.map(function (o) {
    if (!o.exists) return 'TIM ' + o.tim + ': tab tidak ada';
    if (o.error) return 'TIM ' + o.tim + ': ' + o.error;
    return 'TIM ' + o.tim + ': ' + o.filled + '/' + o.rows + ' terisi, temuan ' + o.temuan + (o.names.length ? '  (' + o.names.join(', ') + ')' : '');
  });
  showMsg_('Progres hitung', lines.join('\n'));
}

function menuUrl() {
  var url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  showMsg_('URL web app', url ? url + '\n\nTes: ' + url + '?action=ping' : 'Belum ada deployment. Pilih Deploy > Deployment baru > Aplikasi web.');
}

function showMsg_(title, text) {
  try { var ui = SpreadsheetApp.getUi(); ui.alert(title, text, ui.ButtonSet.OK); }
  catch (e) { Logger.log(title + '\n' + text); }
}
