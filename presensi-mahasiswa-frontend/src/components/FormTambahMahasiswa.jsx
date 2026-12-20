import { memo, useState } from 'react'

const FormTambahMahasiswa = memo(function FormTambahMahasiswa({
  onTambah,
  drafAi,
  onBatalDraf,
  sedangMenyimpan,
}) {
  const [nama, setNama] = useState('')
  const [nim, setNim] = useState('')
  const [status, setStatus] = useState('Hadir')
  const [errors, setErrors] = useState([])
  const [lastDraftId, setLastDraftId] = useState(null)

  // Sinkronkan form saat draf baru dari AI masuk (Human-in-the-Loop: hanya mengisi draf)
  if (drafAi && drafAi.id !== lastDraftId) {
    setLastDraftId(drafAi.id)
    setNama(drafAi.nama || '')
    setNim(drafAi.nim || '')
    setStatus(drafAi.status || 'Hadir')
    setErrors([])
  }

  const handleBatalDraf = () => {
    setNama('')
    setNim('')
    setStatus('Hadir')
    setErrors([])
    if (onBatalDraf) onBatalDraf()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const hasil = await onTambah({ nama, nim, status })

    if (hasil && !hasil.valid) {
      setErrors(hasil.errors)
      return
    }

    setErrors([])
    setNama('')
    setNim('')
    setStatus('Hadir')
  }

  return (
    <section aria-label="Form tambah mahasiswa">
      {drafAi && (
        <div className="draft-banner" role="status">
          <div>
            <strong>Draf dari AI siap ditinjau (Human-in-the-Loop):</strong>{' '}
            Periksa atau lengkapi data di bawah lalu tekan{' '}
            <strong>Konfirmasi &amp; Simpan</strong>. Data tidak pernah disimpan
            otomatis.
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleBatalDraf}
          >
            Batal Draf
          </button>
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <input
          type="text"
          aria-label="Nama mahasiswa"
          placeholder="Nama mahasiswa"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          required
        />
        <input
          type="text"
          aria-label="NIM mahasiswa"
          placeholder="NIM (8-12 digit)"
          value={nim}
          onChange={(e) => setNim(e.target.value)}
          required
        />
        <select
          aria-label="Status presensi"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="Hadir">Hadir</option>
          <option value="Izin">Izin</option>
          <option value="Sakit">Sakit</option>
          <option value="Alpha">Alpha</option>
        </select>
        <button type="submit" disabled={sedangMenyimpan}>
          {sedangMenyimpan
            ? 'Menyimpan...'
            : drafAi
              ? 'Konfirmasi & Simpan'
              : 'Tambah'}
        </button>
      </form>

      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}
    </section>
  )
})

export default FormTambahMahasiswa
