import { useCallback, useEffect, useMemo, useState } from 'react'
import Header from './components/Header'
import PanelAuth from './components/PanelAuth'
import RingkasanPresensi from './components/RingkasanPresensi'
import AiPresensiComposer from './components/AiPresensiComposer'
import FormTambahMahasiswa from './components/FormTambahMahasiswa'
import DaftarMahasiswa from './components/DaftarMahasiswa'
import { MAHASISWA_AWAL } from './data/mahasiswaAwal'
import { useDebounce } from './hooks/useDebounce'
import {
  createStudent,
  fetchStudents,
  loginDosen,
  parsePresensiWithAI,
} from './services/api'
import { filterMahasiswa, validasiMahasiswa } from './utils/presensiUtils'
import './App.css'

const BATAS_PER_HALAMAN = 6
const STORAGE_TOKEN_KEY = 'presensi_jwt_token'
const STORAGE_USER_KEY = 'presensi_user'

function loadStoredSession() {
  try {
    const token = sessionStorage.getItem(STORAGE_TOKEN_KEY) || ''
    const rawUser = sessionStorage.getItem(STORAGE_USER_KEY)
    const user = rawUser ? JSON.parse(rawUser) : null
    return { token, user }
  } catch {
    return { token: '', user: null }
  }
}

function App() {
  const initialSession = useMemo(() => loadStoredSession(), [])
  const [token, setToken] = useState(initialSession.token)
  const [user, setUser] = useState(initialSession.user)

  const [daftar, setDaftar] = useState(MAHASISWA_AWAL)
  const [terhubungBackend, setTerhubungBackend] = useState(false)
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false)
  const [drafAi, setDrafAi] = useState(null)
  const [pesanSukses, setPesanSukses] = useState('')

  const [kataKunci, setKataKunci] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua')

  // Muat data awal dari backend NestJS + PostgreSQL jika server aktif
  useEffect(() => {
    let active = true
    fetchStudents()
      .then((students) => {
        if (!active) return
        setTerhubungBackend(true)
        if (Array.isArray(students) && students.length > 0) {
          setDaftar(students)
        }
      })
      .catch(() => {
        if (!active) return
        setTerhubungBackend(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Optimisasi 1: Debouncing input pencarian (300ms) agar filter tidak berjalan di setiap ketikan
  const debouncedKataKunci = useDebounce(kataKunci, 300)

  // State pagination (Load More) yang otomatis reset saat filter berubah
  const kunciFilter = `${debouncedKataKunci}|${filterStatus}`
  const [halaman, setHalaman] = useState({
    kunci: kunciFilter,
    batas: BATAS_PER_HALAMAN,
  })
  const batasAktif =
    halaman.kunci === kunciFilter ? halaman.batas : BATAS_PER_HALAMAN

  const handleLogin = useCallback(async (credentials) => {
    const res = await loginDosen(credentials)
    setToken(res.accessToken)
    setUser(res.user)
    try {
      sessionStorage.setItem(STORAGE_TOKEN_KEY, res.accessToken)
      sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.user))
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }, [])

  const handleLogout = useCallback(() => {
    setToken('')
    setUser(null)
    setDrafAi(null)
    try {
      sessionStorage.removeItem(STORAGE_TOKEN_KEY)
      sessionStorage.removeItem(STORAGE_USER_KEY)
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }, [])

  // Human-in-the-Loop: AI HANYA menghasilkan draf untuk mengisi form, tidak menyimpan otomatis
  const handleGenerateDraft = useCallback(
    async (text) => {
      setPesanSukses('')
      try {
        const draft = await parsePresensiWithAI(text, token)
        setDrafAi({
          id: Date.now(),
          nama: draft.nama,
          nim: draft.nim,
          status: draft.status,
          fallbackApplied: draft.fallbackApplied,
          catatanNormalisasi: draft.catatanNormalisasi || [],
        })
        return draft
      } catch (err) {
        if (err?.status === 401) {
          handleLogout()
        }
        throw err
      }
    },
    [token, handleLogout],
  )

  const handleBatalDraf = useCallback(() => {
    setDrafAi(null)
  }, [])

  // Optimisasi 2: useCallback agar referensi fungsi stabil dan FormTambahMahasiswa tidak re-render sia-sia
  const tambahMahasiswa = useCallback(
    async (data) => {
      const hasilValidasi = validasiMahasiswa(data, daftar)
      if (!hasilValidasi.valid) {
        return hasilValidasi
      }

      const payload = {
        nama: data.nama.trim(),
        nim: data.nim.trim(),
        status: data.status,
      }

      setSedangMenyimpan(true)
      setPesanSukses('')
      try {
        if (terhubungBackend) {
          const saved = await createStudent(payload)
          setDaftar((prev) => [saved, ...prev])
          setPesanSukses(
            `Presensi ${saved.nama} (${saved.nim}) berhasil dikonfirmasi dan disimpan ke database.`,
          )
        } else {
          const localItem = { id: Date.now(), ...payload }
          setDaftar((prev) => [localItem, ...prev])
          setPesanSukses(
            `Presensi ${localItem.nama} (${localItem.nim}) berhasil dikonfirmasi dan disimpan (mode lokal).`,
          )
        }
        setDrafAi(null)
        return { valid: true, errors: [] }
      } catch (err) {
        return {
          valid: false,
          errors: [err?.message || 'Gagal menyimpan data ke server.'],
        }
      } finally {
        setSedangMenyimpan(false)
      }
    },
    [daftar, terhubungBackend],
  )

  // Optimisasi 2 (lanjutan): useMemo untuk komputasi filter agar tidak dihitung ulang saat state lain berubah
  const daftarTerfilter = useMemo(
    () =>
      filterMahasiswa(daftar, {
        kataKunci: debouncedKataKunci,
        status: filterStatus,
      }),
    [daftar, debouncedKataKunci, filterStatus],
  )

  // Optimisasi 3: Pagination / "Muat Lebih Banyak" agar tidak merender seluruh item sekaligus
  const daftarTampil = useMemo(
    () => daftarTerfilter.slice(0, batasAktif),
    [daftarTerfilter, batasAktif],
  )

  const bisaMuatLagi = daftarTampil.length < daftarTerfilter.length

  const handleMuatLebihBanyak = useCallback(() => {
    setHalaman((prev) => ({
      kunci: kunciFilter,
      batas:
        (prev.kunci === kunciFilter ? prev.batas : BATAS_PER_HALAMAN) +
        BATAS_PER_HALAMAN,
    }))
  }, [kunciFilter])

  return (
    <main className="app">
      <Header judul="Presensi Mahasiswa" />
      <PanelAuth user={user} onLogin={handleLogin} onLogout={handleLogout} />
      <RingkasanPresensi daftar={daftar} />

      <AiPresensiComposer
        sudahLogin={Boolean(token)}
        onGenerateDraft={handleGenerateDraft}
      />

      <FormTambahMahasiswa
        onTambah={tambahMahasiswa}
        drafAi={drafAi}
        onBatalDraf={handleBatalDraf}
        sedangMenyimpan={sedangMenyimpan}
      />

      {pesanSukses && (
        <p className="save-success" role="status">
          {pesanSukses}
        </p>
      )}

      <section className="filter-bar" aria-label="Pencarian dan filter presensi">
        <input
          type="search"
          aria-label="Cari nama atau NIM"
          placeholder="Cari nama atau NIM..."
          value={kataKunci}
          onChange={(e) => setKataKunci(e.target.value)}
        />
        <select
          aria-label="Filter status presensi"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="Semua">Semua Status</option>
          <option value="Hadir">Hadir</option>
          <option value="Izin">Izin</option>
          <option value="Sakit">Sakit</option>
          <option value="Alpha">Alpha</option>
        </select>
      </section>

      <DaftarMahasiswa
        daftar={daftarTampil}
        totalTerfilter={daftarTerfilter.length}
        bisaMuatLagi={bisaMuatLagi}
        onMuatLebihBanyak={handleMuatLebihBanyak}
      />
    </main>
  )
}

export default App
