# Grand SO 2026

Aplikasi bantu Stock Opname: pilih **Tim** dan **Nama**, isi **QTY FISIK** per BIN / ITEM, catat **Item Temuan**, lalu sinkronkan ke Google Sheets. Baris daftar (BIN / ITEM / CATEGORY) bisa ditambah, diubah, dan dihapus langsung dari aplikasi (penghubung versi 1.2).

Satu file HTML, tanpa server dan tanpa database. Data tersimpan di browser dan dikirim ke Google Sheets lewat Google Apps Script.

| File | Isi |
|---|---|
| `index.html` | Aplikasinya |
| `apps-script/Code.gs` | Penghubung ke Google Sheets |

## Format Google Sheet

Satu tab per Tim (`TIM 1` sampai `TIM 10`), judul kolom di baris 1:

```
BIN | ITEM | CATEGORY | QTY SISTEM | QTY FISIK | SELISIH | STATUS
```

Penghubung menambahkan sendiri kolom `NAMA`, `WAKTU`, dan `ID APP`.

## Pasang penghubung (sekali)

1. Buka Google Sheet, lalu **Ekstensi > Apps Script**.
2. Tempel seluruh isi `apps-script/Code.gs`.
3. Ganti `CFG.TOKEN` dengan kode rahasia buatan sendiri, lalu simpan.
4. Jalankan fungsi `setup` sekali dan setujui izinnya.
5. **Deploy > Deployment baru > Aplikasi web**: jalankan sebagai **Saya**, akses **Siapa saja**.
6. Salin URL yang berakhiran `/exec`.

## Pasang di Vercel (disarankan)

1. Impor repo ini di Vercel (Framework Preset: **Other**, tanpa build command).
2. Isi **Environment Variables**:

| Nama | Isi |
|---|---|
| `APPS_SCRIPT_URL` | URL web app Apps Script (berakhiran /exec) |
| `APPS_SCRIPT_TOKEN` | sama dengan CFG.TOKEN di Apps Script |

3. Deploy. Petugas cukup membuka link, lalu memilih Tim dan Nama.

Paket Hobby Vercel hanya untuk pemakaian pribadi / non-komersial.

## Tanpa Vercel

Buka `index.html`, klik **Sheet: atur**, isi URL web app dan token, lalu **Simpan & tes koneksi**.

## Keamanan

**Aplikasi di Vercel tidak memakai PIN:** siapa pun yang tahu alamatnya bisa melihat, mengubah, dan menghapus data SO. Bagikan alamatnya hanya ke tim. Perubahan baris dicatat di tab `LOG_APP`, dan Google Sheets menyimpan riwayat versi untuk memulihkan.

Repo ini publik. **Jangan** commit token, URL web app, data stok, atau nama petugas.
