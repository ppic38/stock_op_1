# Grand SO 2026

Aplikasi bantu Stock Opname: pilih **Tim** dan **Nama**, isi **QTY FISIK** per BIN / ITEM, catat **Item Temuan**, lalu sinkronkan ke Google Sheets.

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

## Sambungkan aplikasi

Buka `index.html`, klik **Sheet: atur** di kanan atas, isi URL web app dan token, lalu **Simpan & tes koneksi**. Cukup sekali di tiap perangkat.

## Keamanan

Repo ini publik. **Jangan** commit token, URL web app, data stok, atau nama petugas.
