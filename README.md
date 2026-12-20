# Aplikasi Presensi Mahasiswa (Fullstack)

Proyek aplikasi **Presensi Mahasiswa** untuk mencatat, mencari, menyaring, dan memantau kehadiran mahasiswa (`Hadir`, `Izin`, `Sakit`, `Alpha`). Proyek ini dibangun menggunakan **React + Vite** pada sisi frontend serta **NestJS + Prisma ORM + PostgreSQL** pada sisi backend dengan pola MVC (*Model-View-Controller*).

---

## Struktur Proyek

```text
Presensi/
├── presensi-mahasiswa-frontend/   # Frontend (React + Vite + Vitest)
│   └── src/
│       ├── components/            # Header, RingkasanPresensi, FormTambahMahasiswa, DaftarMahasiswa, KartuMahasiswa
│       ├── data/                  # Dataset awal mahasiswa
│       ├── hooks/                 # Custom hook useDebounce
│       └── utils/                 # Fungsi JS murni (presensiUtils.js) + Unit Test (presensiUtils.test.js)
├── presensi-mahasiswa-backend/    # Backend REST API (NestJS + Prisma + PostgreSQL)
└── docs/
    ├── screenshot.pdf             # Dokumentasi screenshot Bab 10 (Backend + Prisma)
    └── screenshots/               # Dokumentasi screenshot Bab 12 (Unit Test, Lighthouse, Mobile & Desktop)
```

---

## Fitur Utama

### Frontend (`presensi-mahasiswa-frontend`)
- Menampilkan ringkasan presensi (`Total`, `Hadir` + persentase kehadiran, `Izin`, `Sakit`, `Alpha`).
- Form tambah data mahasiswa dengan validasi input (`nama`, `nim`, `status`, cek NIM duplikat).
- Pencarian berdasarkan nama/NIM (dengan *debouncing* 300ms) dan filter status presensi.
- Daftar kartu mahasiswa dengan pagination (*Muat Lebih Banyak*).

### Backend (`presensi-mahasiswa-backend`)
- **CRUD Lengkap** menggunakan Prisma Client & PostgreSQL:
  - `GET /students` — Menampilkan semua data mahasiswa
  - `GET /students/:id` — Menampilkan detail 1 mahasiswa
  - `POST /students` — Menambahkan data mahasiswa baru
  - `PATCH /students/:id` — Mengubah data / status presensi mahasiswa
  - `DELETE /students/:id` — Menghapus data mahasiswa
- **Query Lanjutan**:
  - `GET /students?status=Hadir` — Filter data berdasarkan status (`where`)
  - `GET /students/stats` — Statistik jumlah mahasiswa per status (`count`)

---

## Cara Menjalankan Proyek

### 1. Backend (`presensi-mahasiswa-backend`)
```bash
cd presensi-mahasiswa-backend
npm install
```
Buat/sesuaikan file `.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/datasiswa?schema=public"
PORT=3000
```
Jalankan migrasi Prisma dan nyalakan server:
```bash
npx prisma migrate dev --name init
npm run start:dev
```
Backend berjalan di `http://localhost:3000`.

### 2. Frontend (`presensi-mahasiswa-frontend`)
```bash
cd presensi-mahasiswa-frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

### 3. Menjalankan Unit Test Frontend (Vitest)
```bash
cd presensi-mahasiswa-frontend
npm test
```

---

## Bab 12 — Testing & Optimisasi Performa

### 1. Fungsi JavaScript Murni & Kontrak Fungsi (`src/utils/presensiUtils.js`)

1. **`validasiMahasiswa(data, daftarExisting)`**
   - **Seharusnya terjadi:** Mengembalikan `{ valid: true, errors: [] }` jika `nama` minimal 2 karakter (setelah *trim*), `nim` berupa 8–12 digit angka, `status` termasuk `['Hadir', 'Izin', 'Sakit', 'Alpha']`, dan `nim` belum ada di `daftarExisting`.
   - **Tidak seharusnya terjadi:** Tidak boleh meloloskan nama kosong/spasi, NIM berhuruf/salah panjang/duplikat, status di luar daftar valid, atau *crash* ketika input `null`/`undefined`.

2. **`hitungRingkasanPresensi(daftar)`**
   - **Seharusnya terjadi:** Mengembalikan `{ total, hadir, izin, sakit, alpha, persentaseHadir }` dengan `persentaseHadir` dibulatkan ke bilangan bulat (`0`–`100`).
   - **Tidak seharusnya terjadi:** Tidak boleh menghasilkan `NaN` atau melempar error ketika `daftar` kosong (`[]`) atau bukan array (`null`/`undefined`).

3. **`filterMahasiswa(daftar, { kataKunci, status })`**
   - **Seharusnya terjadi:** Mengembalikan array baru yang cocok dengan `kataKunci` (mencocokkan `nama` atau `nim`, *case-insensitive*, mengabaikan spasi tepi) dan `status` (atau semua status jika `'Semua'`).
   - **Tidak seharusnya terjadi:** Tidak boleh memutasi array asal (`daftar`) atau melempar error saat input `daftar` tidak valid.

### 2. Unit Testing (Vitest — Pola Arrange-Act-Assert)
File test: `presensi-mahasiswa-frontend/src/utils/presensiUtils.test.js` (total **11 test case**: 4 untuk `validasiMahasiswa`, 3 untuk `hitungRingkasanPresensi`, dan 4 untuk `filterMahasiswa`, masing-masing mencakup *happy path*, *edge case*, dan input tidak valid).

### 3. Optimisasi Performa yang Diterapkan
1. **Menghindari render ulang berlebihan di React (`React.memo`, `useMemo`, `useCallback`):**
   - `Header`, `RingkasanPresensi`, `FormTambahMahasiswa`, `DaftarMahasiswa`, dan `KartuMahasiswa` dibungkus `React.memo`.
   - Komputasi `hitungRingkasanPresensi`, `filterMahasiswa`, dan slicing daftar dibungkus `useMemo`; handler `tambahMahasiswa` dan `handleMuatLebihBanyak` dibungkus `useCallback`.
   - **Dampak:** Saat pengguna mengetik pencarian atau menekan tombol muat lebih banyak, komponen `Header`, `RingkasanPresensi`, dan `FormTambahMahasiswa` tidak ikut re-render, dan filter tidak dihitung ulang jika dependensi tidak berubah.
2. **Debouncing pada input pencarian (`src/hooks/useDebounce.js`):**
   - Kata kunci pencarian ditunda `300ms` sebelum memicu proses filter dan render daftar.
   - **Dampak:** Mengurangi eksekusi fungsi filter dan jumlah re-render DOM secara signifikan saat pengguna mengetik cepat.
3. **Pagination / "Muat Lebih Banyak" (`BATAS_PER_HALAMAN = 6`):**
   - Halaman utama hanya merender 6 kartu mahasiswa terlebih dahulu dengan tombol **Muat Lebih Banyak**, bukan merender seluruh daftar sekaligus.
   - **Dampak:** Memperkecil ukuran DOM awal (*DOM size*), mempercepat *First Contentful Paint (FCP)* dan *Largest Contentful Paint (LCP)*, serta menurunkan *Total Blocking Time (TBT)*.

### 4. Perbandingan Audit Performa Lighthouse (Sebelum vs Sesudah)

Audit dijalankan menggunakan **Google Lighthouse v13.9.1** (emulasi Mobile) pada *production preview* (`npm run build` → `npm run preview`).

| Metrik Lighthouse | Sebelum Optimisasi | Sesudah Optimisasi | Perubahan | Catatan / Tindak Lanjut |
|---|---|---|---|---|
| **Performance** | **100** | **100** | Stabil (100) | FCP `0.8s`, LCP `0.8s`, TBT `0ms`, CLS `0` tetap terjaga meski data bertambah 5× (4 → 20 mahasiswa) berkat pagination 6 item awal, `useDebounce`, dan memoization |
| **Accessibility** | **75** | **100** | **+25** | Memperbaiki kontras warna badge & teks, hierarki heading (`h1` → `h2`), landmark `<main>`, serta `aria-label` pada `<select>` & `<input>` |
| **Best Practices** | **100** | **100** | Stabil (100) | Semantic HTML, validasi input aman, dan lint (`oxlint`) 0 error/warning |
| **SEO** | **82** | **100** | **+18** | Menambahkan `<html lang="id">`, `<title>` deskriptif, `<meta name="description">`, dan `public/robots.txt` |

📄 **Laporan Lengkap Bab 12:** [Word (.docx)](docs/Laporan-Bab-12-Testing-dan-Optimisasi-Performa.docx) | [Markdown (.md)](docs/Laporan-Bab-12-Testing-dan-Optimisasi-Performa.md)

---

## Screenshot Dokumentasi

### Dokumentasi Backend & Prisma (Bab 10)
📄 **[Lihat Dokumentasi Screenshot (PDF)](docs/Screenshot.pdf)**

### Dokumentasi Testing & Optimisasi Performa (Bab 12)
Seluruh screenshot tersimpan di folder [`docs/screenshots/`](docs/screenshots/README.md):

- **Hasil Unit Test (`npm test` / Vitest — 11/11 lulus)**:
  ![Hasil Unit Test](docs/screenshots/bab12-unit-test.png)
- **Lighthouse Sebelum Optimisasi (Performance 100, Accessibility 75, Best Practices 100, SEO 82)**:
  ![Lighthouse Sebelum](docs/screenshots/bab12-lighthouse-before.png)
- **Lighthouse Sesudah Optimisasi (Performance 100, Accessibility 100, Best Practices 100, SEO 100)**:
  ![Lighthouse Sesudah](docs/screenshots/bab12-lighthouse-after.png)
- **Tampilan Desktop (`1280×900`)**:
  ![Tampilan Desktop](docs/screenshots/bab12-desktop.png)
- **Tampilan Mobile (`390×844`)**:
  ![Tampilan Mobile](docs/screenshots/bab12-mobile.png)
