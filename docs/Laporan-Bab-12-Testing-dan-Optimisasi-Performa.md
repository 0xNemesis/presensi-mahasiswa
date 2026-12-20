# Laporan Tugas Bab 12 — Testing & Optimisasi Performa

**Proyek:** Aplikasi Presensi Mahasiswa (`presensi-mahasiswa-frontend`)  
**Stack Frontend:** React 19, Vite 8, Vitest 4.1.12, Oxlint  
**Alat Audit Performa:** Google Lighthouse v13.9.1 (Mobile Emulation, Production Build)

---

## 1. Pendahuluan & Tujuan

Bab 12 berfokus pada peningkatan keandalan kode dan kualitas performa antarmuka aplikasi frontend melalui dua pilar utama:

1. **Automated Unit Testing (Vitest):** Memisahkan logika bisnis inti ke dalam fungsi JavaScript murni (*pure functions*) yang terdefinisi jelas kontraknya, lalu mengujinya secara otomatis menggunakan pola **Arrange–Act–Assert (AAA)** mencakup *happy path*, *edge case*, dan input tidak valid.
2. **Optimisasi Performa, Aksesibilitas, dan SEO:** Mengukur kondisi awal aplikasi menggunakan **Lighthouse**, menerapkan teknik optimisasi rendering React, *debouncing*, *pagination*, perbaikan aksesibilitas (WCAG AA), dan kelengkapan metadata SEO, kemudian mengaudit ulang untuk memverifikasi peningkatan yang terukur.

---

## 2. Fungsi JavaScript Murni & Kontrak Fungsi

Seluruh logika validasi, perhitungan statistik, dan penyaringan data diekstrak ke file [`presensi-mahasiswa-frontend/src/utils/presensiUtils.js`](../presensi-mahasiswa-frontend/src/utils/presensiUtils.js) agar bersifat deterministik, bebas efek samping (*side-effect free*), dan mudah diuji secara terisolasi.

### 2.1 `validasiMahasiswa(data, daftarExisting = [])`
- **Seharusnya terjadi:** Mengembalikan `{ valid: true, errors: [] }` jika `nama` minimal 2 karakter (setelah `.trim()`), `nim` terdiri dari 8–12 digit angka (`/^\d{8,12}$/`), `status` termasuk salah satu dari `['Hadir', 'Izin', 'Sakit', 'Alpha']`, serta `nim` belum terdaftar di `daftarExisting`.
- **Tidak seharusnya terjadi:** Tidak boleh meloloskan nama kosong/hanya spasi, NIM berhuruf/salah panjang/duplikat, status di luar daftar valid, atau melempar error (*crash*) ketika menerima `null`/`undefined`.

### 2.2 `hitungRingkasanPresensi(daftar)`
- **Seharusnya terjadi:** Mengembalikan objek `{ total, hadir, izin, sakit, alpha, persentaseHadir }` dengan `persentaseHadir` berupa bilangan bulat `0`–`100` (`Math.round`).
- **Tidak seharusnya terjadi:** Tidak boleh menghasilkan `NaN` (pembagian nol) atau error ketika `daftar` kosong (`[]`) atau bukan array (`null`/`undefined`).

### 2.3 `filterMahasiswa(daftar, { kataKunci = '', status = 'Semua' } = {})`
- **Seharusnya terjadi:** Mengembalikan array baru berisi mahasiswa yang cocok dengan `kataKunci` pada `nama` atau `nim` (*case-insensitive*, mengabaikan spasi tepi) dan sesuai `status` (atau seluruh status jika `'Semua'`).
- **Tidak seharusnya terjadi:** Tidak boleh memutasi array asal (`daftar`) atau melempar error jika `daftar` bukan array.

---

## 3. Unit Testing dengan Vitest

### 3.1 Instalasi & Konfigurasi
Vitest (`vitest@^4.1.2`, terpasang `v4.1.12`) ditambahkan sebagai `devDependency` pada `presensi-mahasiswa-frontend/package.json` dengan skrip:
- `npm test` → `vitest run` (menjalankan seluruh test sekali hingga selesai)
- `npm run test:watch` → `vitest` (mode *watch* saat pengembangan)

### 3.2 Daftar Kasus Uji (`src/utils/presensiUtils.test.js`)
Seluruh **11 test case** ditulis mengikuti pola **Arrange–Act–Assert (AAA)**:

| No | Fungsi yang Diuji | Kategori | Deskripsi Test Case | Hasil |
|---|---|---|---|---|
| 1 | `validasiMahasiswa` | Happy path | Meloloskan data mahasiswa yang valid | Lulus (`2ms`) |
| 2 | `validasiMahasiswa` | Input tidak valid | Menolak nama kosong/spasi, NIM berhuruf, dan status tidak valid | Lulus (`1ms`) |
| 3 | `validasiMahasiswa` | Edge case | Menolak NIM duplikat yang sudah ada di daftar | Lulus (`0ms`) |
| 4 | `validasiMahasiswa` | Edge case | Menangani input `null` tanpa melempar error | Lulus (`0ms`) |
| 5 | `hitungRingkasanPresensi` | Happy path | Menghitung total, jumlah per status, dan persentase hadir (`40%`) | Lulus (`0ms`) |
| 6 | `hitungRingkasanPresensi` | Edge case | Mengembalikan semua `0` tanpa `NaN` ketika daftar kosong (`[]`) | Lulus (`0ms`) |
| 7 | `hitungRingkasanPresensi` | Input tidak valid | Mengembalikan nilai aman saat input bukan array (`null`) | Lulus (`0ms`) |
| 8 | `filterMahasiswa` | Happy path | Menyaring berdasarkan kata kunci nama (*case-insensitive*, trim spasi) dan status | Lulus (`1ms`) |
| 9 | `filterMahasiswa` | Immutability | Menyaring berdasarkan potongan NIM tanpa memutasi array asal | Lulus (`0ms`) |
| 10 | `filterMahasiswa` | Edge case | Mengembalikan array kosong jika tidak ada data yang cocok | Lulus (`0ms`) |
| 11 | `filterMahasiswa` | Input tidak valid | Mengembalikan array kosong jika `daftar` bukan array (`undefined`) | Lulus (`0ms`) |

### 3.3 Verifikasi Eksekusi Test & Linter
- `npm test` / `npx vitest run --reporter=verbose`: **Test Files: 1 passed (1) | Tests: 11 passed (11)**
- `npm run lint` (`oxlint`): **0 warnings, 0 errors** (12 files, 104 rules)

![Hasil Unit Test Vitest](screenshots/bab12-unit-test.png)
*Gambar 1 — Output eksekusi `npx vitest run --reporter=verbose` yang menunjukkan seluruh 11 unit test lulus.*

---

## 4. Optimisasi Performa, Aksesibilitas, dan SEO

### 4.1 Menghindari Render Ulang Berlebihan di React
- **Implementasi:** Membungkus komponen `Header`, `RingkasanPresensi`, `FormTambahMahasiswa`, `DaftarMahasiswa`, dan `KartuMahasiswa` dengan `React.memo`; membungkus hasil `hitungRingkasanPresensi`, `filterMahasiswa`, serta pemotongan daftar (`slice`) dengan `useMemo`; dan menstabilkan referensi callback `tambahMahasiswa` serta `handleMuatLebihBanyak` menggunakan `useCallback`.
- **Dampak:** Saat pengguna mengetik pencarian atau memuat halaman berikutnya, komponen statis/independen seperti `Header`, `RingkasanPresensi`, dan `FormTambahMahasiswa` tidak ikut re-render.

### 4.2 Debouncing Input Pencarian (`src/hooks/useDebounce.js`)
- **Implementasi:** Membuat *custom hook* `useDebounce(value, 300)` yang menunda pembaruan kata kunci pencarian selama `300ms` setelah pengguna berhenti mengetik.
- **Dampak:** Mencegah eksekusi `filterMahasiswa` dan re-render daftar kartu pada setiap penekanan tombol (*keystroke*).

### 4.3 Pagination / "Muat Lebih Banyak" (`BATAS_PER_HALAMAN = 6`)
- **Implementasi:** Dataset awal diperluas menjadi 20 mahasiswa (`src/data/mahasiswaAwal.js`), namun tampilan awal dibatasi hanya 6 kartu mahasiswa dengan tombol **Muat Lebih Banyak** yang menambahkan 6 kartu per klik (dan otomatis reset ke 6 saat kata kunci/filter status berubah).
- **Dampak:** Menjaga jumlah elemen DOM awal tetap kecil (`65` elemen DOM alih-alih merender seluruh 20 kartu sekaligus), sehingga waktu *First Contentful Paint (FCP)* dan *Largest Contentful Paint (LCP)* tetap cepat (`0.8 s`) dengan *Total Blocking Time (TBT)* `0 ms`.

### 4.4 Perbaikan Aksesibilitas & SEO Berdasarkan Temuan Audit Awal
Berdasarkan hasil audit Lighthouse sebelum optimisasi, seluruh temuan berikut diperbaiki:
1. **Kontras warna (`color-contrast`):** Menggelapkan warna latar badge status (`.status-hadir: #1e7e34`, `.status-izin: #1c5fb8`, `.status-sakit: #8f6200`, `.status-alpha: #b91c1c`), teks sekunder (`#4b5563`), dan tombol primer (`#1d4ed8`) agar memenuhi rasio kontras WCAG AA.
2. **Hierarki heading (`heading-order`):** Mengubah elemen nama mahasiswa pada `KartuMahasiswa` agar mengikuti urutan heading berjenjang (`h1` pada `Header` → `h2` pada kartu).
3. **Landmark semantik (`landmark-one-main`):** Mengganti pembungkus `<div className="app">` menjadi `<main className="app">` serta menggunakan `<header>`, `<section>`, dan `<article>`.
4. **Label aksesibilitas kontrol formulir (`select-name`):** Menambahkan atribut `aria-label` yang jelas pada seluruh `<input>` dan `<select>`.
5. **Metadata SEO & Crawler (`meta-description`, `robots-txt`):** Mengubah `<html lang="id">`, memperbarui `<title>Presensi Mahasiswa</title>`, menambahkan `<meta name="description" ... />` di `index.html`, serta menyediakan file `public/robots.txt` (`User-agent: *` / `Allow: /`).
6. **Responsivitas Mobile:** Menambahkan media query `@media (max-width: 600px)` agar form & filter berubah menjadi tata letak 1 kolom dan ringkasan menjadi grid 2 kolom.

---

## 5. Hasil Audit Lighthouse (Sebelum vs Sesudah Optimisasi)

### 5.1 Metodologi Pengujian
Kedua audit dilakukan pada kondisi yang setara agar adil dan reprodusibel:
- **Mode:** Production build (`vite build` + `vite preview` di `http://127.0.0.1:4173/`)
- **Alat:** Google Lighthouse CLI `v13.9.1` (emulasi perangkat Mobile, 4 kategori utama: Performance, Accessibility, Best Practices, SEO)
- **Sebelum optimisasi:** Build produksi awal (`dist` dari versi sebelum Bab 12, 4 mahasiswa, tanpa optimisasi)
- **Sesudah optimisasi:** Build produksi terbaru (`npm run build` setelah seluruh implementasi Bab 12, 20 mahasiswa)

### 5.2 Tabel Perbandingan Skor & Core Web Vitals

| Metrik | Sebelum Optimisasi | Sesudah Optimisasi | Perubahan |
|---|---:|---:|---|
| **Performance** | **100** | **100** | Stabil sempurna (100) meski data 5× lebih banyak + fitur baru |
| **Accessibility** | **75** | **100** | **+25 poin** (seluruh 4 audit gagal teratasi) |
| **Best Practices** | **100** | **100** | Stabil sempurna (100) |
| **SEO** | **82** | **100** | **+18 poin** (seluruh 2 audit gagal teratasi) |
| First Contentful Paint (FCP) | `0.8 s` | `0.8 s` | Stabil (`< 1.8 s`, zona hijau) |
| Largest Contentful Paint (LCP) | `0.8 s` | `0.8 s` | Stabil (`< 2.5 s`, zona hijau) |
| Total Blocking Time (TBT) | `0 ms` | `0 ms` | Stabil (`0 ms`, tanpa blokir main thread) |
| Cumulative Layout Shift (CLS) | `0` | `0` | Stabil (`0`, tanpa pergeseran tata letak) |
| Speed Index (SI) | `0.8 s` | `0.8 s` | Stabil (`< 3.4 s`, zona hijau) |
| Total Transfer Size | `71 KiB` | `73 KiB` | Hanya +2 KiB untuk seluruh fitur pencarian, filter, validasi & 20 data |
| Jumlah Elemen DOM Awal | `42` | `65` | Terjaga kecil berkat pagination 6 item (dari 20 data) |

### 5.3 Ringkasan Audit yang Diperbaiki

| Audit Lighthouse | Kategori | Sebelum | Sesudah | Solusi yang Diterapkan |
|---|---|---|---|---|
| `color-contrast` | Accessibility | Gagal (`0`) | **Lulus (`1`)** | Penyesuaian palet warna badge, tombol, dan teks sesuai WCAG AA |
| `heading-order` | Accessibility | Gagal (`0`) | **Lulus (`1`)** | Urutan heading konsisten `h1` → `h2` |
| `landmark-one-main` | Accessibility | Gagal (`0`) | **Lulus (`1`)** | Menggunakan elemen semantik `<main className="app">` |
| `select-name` | Accessibility | Gagal (`0`) | **Lulus (`1`)** | Menambahkan `aria-label` pada seluruh elemen `<select>` dan `<input>` |
| `meta-description` | SEO | Gagal (`0`) | **Lulus (`1`)** | Menambahkan `<meta name="description">` di `index.html` |
| `robots-txt` | SEO | Gagal (`0`) | **Lulus (`1`)** | Menambahkan file `public/robots.txt` yang valid |

### 5.4 Bukti Screenshot Audit Lighthouse

#### Sebelum Optimisasi (Performance: 100 | Accessibility: 75 | Best Practices: 100 | SEO: 82)
![Lighthouse Sebelum Optimisasi](screenshots/bab12-lighthouse-before.png)
*Gambar 2 — Laporan Lighthouse pada build sebelum optimisasi.*

#### Sesudah Optimisasi (Performance: 100 | Accessibility: 100 | Best Practices: 100 | SEO: 100)
![Lighthouse Sesudah Optimisasi](screenshots/bab12-lighthouse-after.png)
*Gambar 3 — Laporan Lighthouse pada build sesudah optimisasi, mencapai skor 100 di keempat kategori.*

---

## 6. Dokumentasi Tampilan Aplikasi (Desktop & Mobile)

### 6.1 Tampilan Desktop (`1280×900`)
![Tampilan Desktop](screenshots/bab12-desktop.png)
*Gambar 4 — Tampilan antarmuka Presensi Mahasiswa pada layar Desktop (`1280×900`), memperlihatkan ringkasan presensi, form tambah mahasiswa, bar pencarian & filter status, 6 kartu mahasiswa pertama, serta tombol pagination "Muat Lebih Banyak".*

### 6.2 Tampilan Mobile (`390×844`)
![Tampilan Mobile](screenshots/bab12-mobile.png)
*Gambar 5 — Tampilan antarmuka responsif pada layar Mobile (`390×844`), dengan grid ringkasan 2 kolom, input form/filter vertikal tanpa overflow horizontal, serta badge status berkontras tinggi.*

---

## 7. Keterangan File Screenshot (`docs/screenshots/`)

| File | Keterangan |
|---|---|
| [`docs/screenshots/bab12-unit-test.png`](screenshots/bab12-unit-test.png) | Hasil eksekusi unit test Vitest (`11 passed / 11`) |
| [`docs/screenshots/bab12-lighthouse-before.png`](screenshots/bab12-lighthouse-before.png) | Laporan audit Lighthouse **sebelum** optimisasi (`100 / 75 / 100 / 82`) |
| [`docs/screenshots/bab12-lighthouse-after.png`](screenshots/bab12-lighthouse-after.png) | Laporan audit Lighthouse **sesudah** optimisasi (`100 / 100 / 100 / 100`) |
| [`docs/screenshots/bab12-desktop.png`](screenshots/bab12-desktop.png) | Tampilan aplikasi teroptimisasi pada viewport **Desktop** (`1280×900`) |
| [`docs/screenshots/bab12-mobile.png`](screenshots/bab12-mobile.png) | Tampilan aplikasi teroptimisasi pada viewport **Mobile** (`390×844`) |
| [`docs/screenshots/README.md`](screenshots/README.md) | Indeks keterangan lengkap seluruh screenshot Bab 12 |

---

## 8. Kesimpulan

1. Logika inti aplikasi presensi telah dipisahkan ke fungsi murni (`validasiMahasiswa`, `hitungRingkasanPresensi`, `filterMahasiswa`) dan terverifikasi otomatis melalui **11 unit test Vitest** yang seluruhnya lulus (**100% pass**) dengan `0` error/warning pada linter (`oxlint`).
2. Penerapan optimisasi React (`React.memo`, `useMemo`, `useCallback`), *debouncing* pencarian (`300ms`), dan *pagination* (`6` item awal dari `20` data) berhasil mempertahankan skor **Performance 100** (`FCP 0.8s`, `LCP 0.8s`, `TBT 0ms`, `CLS 0`) meskipun ukuran dataset meningkat 5× lipat dan fitur aplikasi bertambah.
3. Tindak lanjut atas temuan audit Lighthouse berhasil meningkatkan skor **Accessibility** dari **75 → 100 (+25)** dan **SEO** dari **82 → 100 (+18)**, sehingga seluruh empat kategori Lighthouse mencapai skor sempurna **100 / 100 / 100 / 100**.
