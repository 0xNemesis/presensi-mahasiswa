export const STATUS_VALID = ['Hadir', 'Izin', 'Sakit', 'Alpha']

/**
 * Validasi input data mahasiswa sebelum ditambahkan ke daftar presensi.
 *
 * Kontrak fungsi:
 * - Seharusnya: mengembalikan { valid: true, errors: [] } jika nama minimal 2 karakter,
 *   NIM berupa 8-12 digit angka, status termasuk STATUS_VALID, dan NIM belum duplikat.
 * - Tidak seharusnya: meloloskan input kosong/spasi, NIM non-angka/panjang salah/duplikat,
 *   status tidak valid, atau crash saat menerima input null/undefined.
 */
export function validasiMahasiswa(data, daftarExisting = []) {
  const errors = []

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Data mahasiswa tidak valid'] }
  }

  const nama = typeof data.nama === 'string' ? data.nama.trim() : ''
  const nim = typeof data.nim === 'string' ? data.nim.trim() : ''
  const status = typeof data.status === 'string' ? data.status : ''

  if (nama.length < 2) {
    errors.push('Nama mahasiswa minimal 2 karakter')
  }

  if (!/^\d{8,12}$/.test(nim)) {
    errors.push('NIM harus berupa 8 sampai 12 digit angka')
  }

  if (!STATUS_VALID.includes(status)) {
    errors.push('Status presensi tidak valid')
  }

  if (Array.isArray(daftarExisting) && nim) {
    const sudahAda = daftarExisting.some(
      (m) => m && typeof m.nim === 'string' && m.nim.trim() === nim,
    )
    if (sudahAda) {
      errors.push(`NIM ${nim} sudah terdaftar`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Menghitung ringkasan jumlah presensi dan persentase kehadiran.
 *
 * Kontrak fungsi:
 * - Seharusnya: mengembalikan total, jumlah per status (hadir, izin, sakit, alpha),
 *   dan persentaseHadir (0-100 dibulatkan ke bilangan bulat).
 * - Tidak seharusnya: mengembalikan NaN atau melempar error ketika daftar kosong
 *   atau bukan array; item dengan status tidak dikenal tidak boleh mengacaukan hitungan.
 */
export function hitungRingkasanPresensi(daftar) {
  if (!Array.isArray(daftar) || daftar.length === 0) {
    return {
      total: 0,
      hadir: 0,
      izin: 0,
      sakit: 0,
      alpha: 0,
      persentaseHadir: 0,
    }
  }

  let hadir = 0
  let izin = 0
  let sakit = 0
  let alpha = 0

  for (const m of daftar) {
    if (!m || typeof m !== 'object') continue
    if (m.status === 'Hadir') hadir += 1
    else if (m.status === 'Izin') izin += 1
    else if (m.status === 'Sakit') sakit += 1
    else if (m.status === 'Alpha') alpha += 1
  }

  const total = daftar.length
  const persentaseHadir = Math.round((hadir / total) * 100)

  return {
    total,
    hadir,
    izin,
    sakit,
    alpha,
    persentaseHadir,
  }
}

/**
 * Menyaring daftar mahasiswa berdasarkan kata kunci (nama/NIM) dan status presensi.
 *
 * Kontrak fungsi:
 * - Seharusnya: mengembalikan array baru sesuai kata kunci (case-insensitive, trim spasi)
 *   dan status yang dipilih ('Semua' berarti tanpa filter status).
 * - Tidak seharusnya: memutasi array asal atau crash jika daftar/filter tidak valid.
 */
export function filterMahasiswa(
  daftar,
  { kataKunci = '', status = 'Semua' } = {},
) {
  if (!Array.isArray(daftar)) {
    return []
  }

  const query = typeof kataKunci === 'string' ? kataKunci.trim().toLowerCase() : ''
  const filterStatus = typeof status === 'string' ? status : 'Semua'

  return daftar.filter((m) => {
    if (!m || typeof m !== 'object') return false

    const cocokStatus = filterStatus === 'Semua' || m.status === filterStatus
    if (!cocokStatus) return false

    if (!query) return true

    const nama = typeof m.nama === 'string' ? m.nama.toLowerCase() : ''
    const nim = typeof m.nim === 'string' ? m.nim.toLowerCase() : ''
    return nama.includes(query) || nim.includes(query)
  })
}
