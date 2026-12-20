import { describe, expect, it } from 'vitest'
import {
  filterMahasiswa,
  hitungRingkasanPresensi,
  validasiMahasiswa,
} from './presensiUtils'

describe('validasiMahasiswa', () => {
  it('meloloskan data mahasiswa yang valid (happy path)', () => {
    // Arrange
    const input = { nama: 'Raka Pratama', nim: '2301010099', status: 'Hadir' }
    const existing = [{ id: 1, nama: 'Budi', nim: '2301010001', status: 'Hadir' }]

    // Act
    const hasil = validasiMahasiswa(input, existing)

    // Assert
    expect(hasil.valid).toBe(true)
    expect(hasil.errors).toEqual([])
  })

  it('menolak input dengan nama kosong, NIM mengandung huruf, dan status tidak valid', () => {
    // Arrange
    const inputTidakValid = { nama: ' ', nim: '23AB100', status: 'Bolos' }

    // Act
    const hasil = validasiMahasiswa(inputTidakValid)

    // Assert
    expect(hasil.valid).toBe(false)
    expect(hasil.errors).toContain('Nama mahasiswa minimal 2 karakter')
    expect(hasil.errors).toContain('NIM harus berupa 8 sampai 12 digit angka')
    expect(hasil.errors).toContain('Status presensi tidak valid')
  })

  it('menolak NIM duplikat yang sudah ada di daftar (edge case)', () => {
    // Arrange
    const existing = [
      { id: 1, nama: 'Budi Santoso', nim: '2301010001', status: 'Hadir' },
    ]
    const inputDuplikat = {
      nama: 'Budi Baru',
      nim: '2301010001',
      status: 'Izin',
    }

    // Act
    const hasil = validasiMahasiswa(inputDuplikat, existing)

    // Assert
    expect(hasil.valid).toBe(false)
    expect(hasil.errors).toContain('NIM 2301010001 sudah terdaftar')
  })

  it('menangani input null tanpa melempar error (edge case)', () => {
    // Arrange
    const inputNull = null

    // Act
    const hasil = validasiMahasiswa(inputNull)

    // Assert
    expect(hasil.valid).toBe(false)
    expect(hasil.errors).toEqual(['Data mahasiswa tidak valid'])
  })
})

describe('hitungRingkasanPresensi', () => {
  it('menghitung total, jumlah per status, dan persentase hadir dengan benar (happy path)', () => {
    // Arrange
    const daftar = [
      { id: 1, nama: 'Budi', nim: '2301010001', status: 'Hadir' },
      { id: 2, nama: 'Siti', nim: '2301010002', status: 'Hadir' },
      { id: 3, nama: 'Andi', nim: '2301010003', status: 'Izin' },
      { id: 4, nama: 'Dewi', nim: '2301010004', status: 'Sakit' },
      { id: 5, nama: 'Eko', nim: '2301010005', status: 'Alpha' },
    ]

    // Act
    const hasil = hitungRingkasanPresensi(daftar)

    // Assert
    expect(hasil).toEqual({
      total: 5,
      hadir: 2,
      izin: 1,
      sakit: 1,
      alpha: 1,
      persentaseHadir: 40,
    })
  })

  it('mengembalikan semua 0 tanpa NaN ketika daftar kosong (edge case)', () => {
    // Arrange
    const daftarKosong = []

    // Act
    const hasil = hitungRingkasanPresensi(daftarKosong)

    // Assert
    expect(hasil).toEqual({
      total: 0,
      hadir: 0,
      izin: 0,
      sakit: 0,
      alpha: 0,
      persentaseHadir: 0,
    })
    expect(Number.isNaN(hasil.persentaseHadir)).toBe(false)
  })

  it('mengembalikan nilai aman saat input bukan array (input tidak valid)', () => {
    // Arrange
    const inputSalah = null

    // Act
    const hasil = hitungRingkasanPresensi(inputSalah)

    // Assert
    expect(hasil.total).toBe(0)
    expect(hasil.persentaseHadir).toBe(0)
  })
})

describe('filterMahasiswa', () => {
  const sampleData = [
    { id: 1, nama: 'Budi Santoso', nim: '2301010001', status: 'Hadir' },
    { id: 2, nama: 'Siti Nurhaliza', nim: '2301010002', status: 'Izin' },
    { id: 3, nama: 'Andi Pratama', nim: '2301010003', status: 'Hadir' },
    { id: 4, nama: 'Dewi Lestari', nim: '2301010004', status: 'Alpha' },
  ]

  it('menyaring berdasarkan kata kunci nama secara case-insensitive dan status (happy path)', () => {
    // Arrange
    const opsi = { kataKunci: '  budi  ', status: 'Hadir' }

    // Act
    const hasil = filterMahasiswa(sampleData, opsi)

    // Assert
    expect(hasil).toHaveLength(1)
    expect(hasil[0].nim).toBe('2301010001')
  })

  it('menyaring berdasarkan potongan NIM tanpa memutasi array asal', () => {
    // Arrange
    const salinanAwal = [...sampleData]
    const opsi = { kataKunci: '0004', status: 'Semua' }

    // Act
    const hasil = filterMahasiswa(sampleData, opsi)

    // Assert
    expect(hasil).toHaveLength(1)
    expect(hasil[0].nama).toBe('Dewi Lestari')
    expect(sampleData).toEqual(salinanAwal)
  })

  it('mengembalikan array kosong jika tidak ada data yang cocok (edge case)', () => {
    // Arrange
    const opsi = { kataKunci: 'tidak-ada', status: 'Hadir' }

    // Act
    const hasil = filterMahasiswa(sampleData, opsi)

    // Assert
    expect(hasil).toEqual([])
  })

  it('mengembalikan array kosong jika daftar bukan array (input tidak valid)', () => {
    // Arrange
    const daftarTidakValid = undefined

    // Act
    const hasil = filterMahasiswa(daftarTidakValid, { kataKunci: 'Budi' })

    // Assert
    expect(hasil).toEqual([])
  })
})
