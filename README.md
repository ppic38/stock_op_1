# Grand SO DC 2026

Aplikasi bantu Stock Opname: pilih **Tim** dan **Nama**, isi **QTY FISIK** per BIN / ITEM, catat **Item Temuan**, dan setiap isian **langsung terkirim** ke Google Sheets. Baris daftar (BIN / ITEM / CATEGORY) bisa ditambah, diubah, dan dihapus langsung dari aplikasi. Nama petugas muncul sesuai Tim, dan dataset diupload dari file Excel lewat menu **Dataset** (penghubung versi 1.4).

Satu file HTML tanpa database. Data tersimpan di browser dan dikirim ke Google Sheets lewat Google Apps Script.

| File | Isi |
|---|---|
| `index.html` | Aplikasinya |
| `apps-script/Code.gs` | Penghubung ke Google Sheets |
| `apps-script/PIC.gs` | Opsional: mengisi tab PIC otomatis (cara pasang ada di kepala file) |
| `api/sheet.js` | Perantara di Vercel |
| `api/_items.js` | Daftar nama item untuk Item Temuan (terenkripsi) |
| `tools/build-items.js` | Pembuat `api/_items.js` |

## Daftar nama item

Di **Item Temuan**, nama item dipilih dari daftar (tidak diketik bebas) dan kategori terisi otomatis. Daftarnya berasal dari file *Item Library*; hanya nama dan kategori yang dipakai, dienkripsi dengan `APPS_SCRIPT_TOKEN`.

Untuk memperbarui daftar, atau setelah mengganti token:

```
$env:APPS_SCRIPT_TOKEN='token-anda'
node tools/build-items.js "C:\lokasi\Item Library.csv"
```

Lalu commit `api/_items.js` dan push.

## Format Google Sheet

Satu tab per Tim (`TIM 1` sampai `TIM 10`), judul kolom di baris 1:

```
BIN | ITEM | CATEGORY | QTY SISTEM | QTY FISIK | SELISIH | STATUS
```

Penghubung menambahkan sendiri kolom `NAMA`, `WAKTU`, dan `ID APP`.

Tab `PETUGAS` berisi dua kolom. Nama tanpa Tim muncul di semua Tim. Nama baru juga bisa ditambahkan dari layar Mulai.

```
NAMA PETUGAS | TIM
A1           | TIM 1
```

## Upload dan hapus dataset

Di menu **Dataset**, pilih file `.xlsx` atau `.csv` dengan judul kolom `BIN`, `ITEM`, `CATEGORY`, `QTY SISTEM`. Satu file boleh berisi sheet `TIM 1` sampai `TIM 10`, satu sheet dengan kolom `TIM`, atau satu sheet untuk satu Tim yang dipilih.

- **Ganti** menghapus isi lama tab Tim itu (termasuk hitungan); **Tambahkan** hanya menambah baris yang belum ada.
- Sebelum diganti atau dihapus, isi tab disalin ke tab tersembunyi `ARSIP TIM n` (3 salinan terakhir).
- Perangkat yang masih memegang dataset lama ditolak saat mengirim, lalu mengambil data baru sendiri. Isian yang belum sempat terkirim ditampilkan lalu dibuang.

## File asli, Master Item, dan QTY SISTEM

- **File asli** (sheet dengan kolom `Blok`, `Kategori Bin`, `Bin`, `Item Name`, `Category`, `Saldo`) langsung dibagi ke TIM menurut **Pembagian Blok per Tim** (tab `PEMBAGIAN`).
- **Master Item** (tab `MASTER ITEM`): ganti nama / kategori yang diterapkan otomatis saat upload. Diisi lewat **Upload perbaikan** di kartu Cocokkan.
- **Upload QTY SISTEM**: file *Inventory Summary* (`Name - Variant`, `Ending`) disimpan di tab `QTY SISTEM`, dipakai tab `PIC` dan **Rekap per item**. Daftar item keduanya = semua nama di file itu, ditambah nama di dataset yang tidak ada di file (QTY SISTEM 0).
- **Rekap per item**: item, kategori, QTY SISTEM, QTY input, selisih, **HIT 1 − HIT 2** (hanya BIN yang hitungan 2-nya dipakai), dan **KETERANGAN** bebas. Semua kolom bisa diurutkan, dan bisa diunduh sebagai Excel. Keterangan disimpan di tab `KETERANGAN ITEM` (perlu `Code.gs` versi 1.9.9), tidak hilang saat QTY SISTEM diupload ulang, dan belum ikut ke file export.
- **Unduh Excel dan Berita Acara**: angkanya sama dengan Rekap per item. In Stock diambil dari tab `QTY SISTEM`, bukan dari template yang tersimpan di browser (MOKA melewati baris yang In Stock = Actual Stock). Item berstok yang tidak ada di BIN mana pun dicatat 0 setelah semua BIN dihitung.

## Antrean simpan (versi 2.0)

Apps Script menyimpan satu per satu. Kiriman yang menunggu lebih dari 30 detik ditolak dengan "Server sedang sibuk". Supaya antreannya pendek:

- **Isian dikumpulkan**: isian pertama langsung dikirim, yang menyusul dalam 15 detik jadi satu kiriman. Isian tetap tersimpan di perangkat, dan langsung dikirim saat aplikasi ditinggalkan.
- **Dicoba lagi sendiri**: penolakan karena sibuk diulang sampai 3 kali, termasuk saat mengunci rak.
- **Daftar Hitungan 2** (`Code.gs` 2.0): tab TIM dibaca tanpa menahan antrean, paling sering sekali per 60 detik. Admin bisa memaksa dengan **Muat ulang**. Bila ada perubahan selagi dibaca, atau satu tab gagal dibaca, penyusunan dibatalkan dan daftar terakhir tetap dipakai.

Halaman ini tetap jalan dengan `Code.gs` 1.9.9; poin terakhir baru berlaku setelah versi 2.0 dideploy.

## Hitungan 2 per item (versi 1.9.8)

Hitungan 2 ada di dalam Stock Opname: Tim, anggota, PIC, dan password sama. Daftarnya disusun sendiri oleh script di tab `HITUNGAN 2`; tidak ada tombol untuk memasukkannya.

1. **Yang masuk**: item yang semua BIN-nya, di semua Tim, sudah dihitung dan raknya terkunci, yang jumlahnya beda dengan QTY SISTEM item itu (tab `QTY SISTEM`), dan punya BIN yang selisih. Hanya BIN yang selisih (QTY FISIK beda dengan QTY SISTEM di tab TIM; QTY SISTEM yang minus dianggap 0) yang dihitung ulang.
2. **Belum milik siapa pun** sampai dibagikan. Admin membuka menu **Hitungan 2** → **Pindahkan tugas** → pilih asal dan Tim tujuan → centang BIN → **Pindahkan**. Satu centang = satu BIN beserta semua item selisih di dalamnya. **Kembalikan** membuatnya bebas lagi. Tim penghitungnya disimpan di kolom `DIHITUNG OLEH`; bila barisnya sempat keluar dari daftar (raknya dibuka lagi), pembagiannya diingat di tab `INGATAN HITUNGAN 2`.
3. Admin menekan **Buka kunci Hitungan 2** (bawaannya terkunci; tab `BUKA HITUNGAN 2`). Selama terkunci, tim tidak bisa melihat isinya dan script menolak isiannya.
4. Tim membuka menu **Hitungan 2**: BIN tugasnya dan item selisih di dalamnya, tanpa angka sistem dan tanpa hitungan 1. Isi semua baris (0 bila barangnya tidak ada), lalu kunci raknya (tab `KUNCI RAK HITUNGAN 2`).
5. **Rekap progress** (admin): yang belum dibagikan, kemajuan tiap Tim, rincian, dan koreksi.
6. Tab TIM tetap berisi hitungan 1. Angka akhir = `HITUNG 2` bila diisi selain 0; bila 0 atau belum diisi, QTY FISIK. Untuk BIN yang ternyata kosong, admin mengoreksi hitungan 1 menjadi 0. Bila hitungan 1 suatu baris diubah, hasil hitung ulang baris itu batal dan dicatat di tab `KOREKSI`.
7. Menu **Rekap**, tabel selisih per item: AKHIR dan SELISIH baru dihitung bila semua BIN item itu sudah terkunci. BIN yang belum dikunci ditandai.

Koreksi admin dan menu kunci hanya ada bila login diaktifkan di Vercel. Dengan `Code.gs` di bawah 1.9.8, hitungan 1 tetap jalan, tetapi menu admin Hitungan 2 hanya menampilkan pesan untuk memperbarui script.

## Oper BIN (versi 1.9.5)

- **Oper BIN** (admin): pilih Tim asal, Tim tujuan, dan BIN-nya. Semua baris BIN itu, beserta angka, nama, dan jamnya, pindah dari tab TIM asal ke tab TIM tujuan, dan tercatat di tab `OPER BIN`. Ditolak bila salah satu Tim sudah submit hitungan 1, rak terkait sedang dikunci, atau BIN itu sudah punya hasil hitungan 2. Isian yang belum terkirim dari HP Tim asal tidak ikut pindah; HP itu menampilkan daftarnya untuk diketik ulang.
- Mengupload ulang dataset dengan pembagian per Blok mengembalikan BIN ke pembagian awal.

## Password Tim, kunci per rak, dan jam input (versi 1.7)

- **Password Tim**: akun Stock Opname tidak pakai kata sandi akun. Setelah memilih Tim, masukkan password Tim itu. Passwordnya ada di tab `PASS TIM` (baris 1 judul, `TIM | PASS`); huruf besar / kecil dianggap sama. Tim tanpa password tidak bisa dibuka. Pakai password yang tidak mudah ditebak; menggantinya di Sheet langsung mengeluarkan perangkat yang memakai password lama. Password Tim tidak disimpan di perangkat: diminta lagi setelah halaman dimuat ulang atau setelah kembali ke layar pilih Tim. Begitu benar, langsung masuk ke halaman hitung. Isian yang belum terkirim saat halaman dimuat ulang tetap tersimpan dan dikirim setelah password dimasukkan lagi.
- **Kunci per rak**: rak = huruf dan nomor di depan BIN (`E1.5` → rak E1, `B1.L` → rak B1, `LP1.2` → rak LP1). Di menu Hitung, ketuk rak untuk melihat isinya, lalu tekan **Kunci rak …**. Isian rak itu tidak bisa diubah lagi; hanya admin yang bisa **Buka** (di menu Hitung atau Jam Input). Item yang semua BIN-nya sudah terkunci dan jumlahnya selisih masuk Hitungan 2 sendiri. Daftar rak terkunci disimpan di tab `KUNCI RAK`. Perlu `Code.gs` versi 1.8.
- **Riwayat** (admin), tab *Riwayat input*: jam isian pertama dan terakhir tiap Tim, dan rincian per jam: BIN, item, jumlah, dan siapa yang mengisi. Yang tercatat adalah waktu terakhir tiap baris diisi.
- **Riwayat** (admin), tab *Riwayat perubahan*: setiap angka yang diganti (hitungan 1, item temuan, hitungan 2, koreksi admin): angka lama, angka baru, jam, siapa yang mengubah, dan siapa yang mengisi sebelumnya. Dibaca dari tab `LOG_UBAH`, 1000 terbaru. Perlu `Code.gs` versi 1.9.4; perubahan sebelum itu tidak tercatat.
- **Riwayat** (admin), tab *Riwayat hapus*: item temuan, baris daftar, isian QTY, dan dataset yang dihapus, beserta jam dan siapa yang menghapus. Dibaca dari tab `LOG_APP`. Perlu `Code.gs` versi 1.9.3; item temuan yang dihapus sebelum itu hanya tercatat jumlahnya.

Urutan memperbarui: deploy `Code.gs` versi terbaru dulu, baru terbitkan aplikasinya. Aplikasi lama tetap jalan dengan script baru, tetapi aplikasi baru butuh script 1.7 untuk membuka Tim.

## Pasang penghubung (sekali)

1. Buka Google Sheet, lalu **Ekstensi > Apps Script**.
2. Tempel seluruh isi `apps-script/Code.gs`.
3. Ganti `CFG.TOKEN` dengan kode rahasia buatan sendiri, lalu simpan.
4. Jalankan fungsi `setup` sekali dan setujui izinnya.
5. **Deploy > Deployment baru > Aplikasi web**: jalankan sebagai **Saya**, akses **Siapa saja**.
6. Salin URL yang berakhiran `/exec`.

**Memperbarui script:** tempel ulang `Code.gs`, isi lagi `CFG.TOKEN`, simpan, lalu **Deploy > Kelola deployment > ikon pensil > Versi: Versi baru > Deploy**. URL tidak berubah.

## Pasang di Vercel (disarankan)

1. Impor repo ini di Vercel (Framework Preset: **Other**, tanpa build command).
2. Isi **Environment Variables**:

| Nama | Isi |
|---|---|
| `APPS_SCRIPT_URL` | URL web app Apps Script (berakhiran /exec) |
| `APPS_SCRIPT_TOKEN` | sama dengan CFG.TOKEN di Apps Script |
| `SANDI_ADMIN` | kata sandi akun admin (menu Rekap, Riwayat, dan Dataset) |

3. Deploy. Setiap mengubah variabel di atas, **Redeploy**.

Login aktif bila `SANDI_ADMIN` diisi; pakai minimal 8 karakter. Akun Stock Opname memakai password Tim dari tab `PASS TIM`, jadi `SANDI_PENGISI` sudah tidak dipakai. Sesi admin berlaku 14 hari; sesi Tim hanya selama halaman terbuka. Keduanya putus bila kata sandi atau password Tim diganti.

Paket Hobby Vercel hanya untuk pemakaian pribadi / non-komersial.

## Tanpa Vercel

Buka `index.html`, ketuk **Belum tersambung ke Sheet** di bagian atas, isi URL web app dan token, lalu **Simpan & tes koneksi**. Tanpa Vercel, pilihan nama item hanya berasal dari dataset yang sudah dimuat.

## Keamanan

**Tanpa `SANDI_ADMIN`, aplikasi terbuka (password Tim juga tidak diperiksa):** siapa pun yang tahu alamatnya bisa melihat, mengubah, dan menghapus data SO. Dengan login aktif, server menolak permintaan tanpa sesi, hanya admin yang bisa upload/hapus dataset, dan akun pengisi tidak menerima QTY SISTEM. Bagikan alamatnya hanya ke tim. Perubahan baris dicatat di tab `LOG_APP`, dan Google Sheets menyimpan riwayat versi untuk memulihkan.

Repo ini publik. **Jangan** commit token, URL web app, data stok, atau nama petugas.
