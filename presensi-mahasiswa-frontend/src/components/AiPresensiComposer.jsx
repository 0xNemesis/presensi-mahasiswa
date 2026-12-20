import { memo, useState } from 'react'

const AiPresensiComposer = memo(function AiPresensiComposer({
  sudahLogin,
  onGenerateDraft,
}) {
  const [teks, setTeks] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [infoNormalisasi, setInfoNormalisasi] = useState([])
  const [hasilTerakhir, setHasilTerakhir] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfoNormalisasi([])
    setHasilTerakhir(null)

    const trimmed = teks.trim()
    if (trimmed.length < 3) {
      setError('Teks minimal 3 karakter.')
      return
    }

    setLoading(true)
    try {
      const hasil = await onGenerateDraft(trimmed)
      setHasilTerakhir({
        nama: hasil?.nama ?? '',
        nim: hasil?.nim ?? '',
        status: hasil?.status ?? 'Hadir',
      })
      if (hasil?.fallbackApplied && Array.isArray(hasil.catatanNormalisasi)) {
        setInfoNormalisasi(hasil.catatanNormalisasi)
      }
    } catch (err) {
      setError(
        err?.message ||
          'Layanan AI sedang bermasalah, silakan isi form presensi secara manual.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="ai-composer" aria-label="AI Presensi Composer">
      <div className="ai-composer-header">
        <h2>AI Presensi Composer (Draf Otomatis)</h2>
        <span className="ai-badge">Human-in-the-Loop</span>
      </div>
      <p className="ai-privacy-note">
        Ketik kalimat bebas untuk mengisi form sebagai draf. Teks diproses
        layanan AI pihak ketiga (Groq) melalui backend — hindari memasukkan data
        sensitif (no. telepon, alamat, detail medis).
      </p>

      <form className="ai-form" onSubmit={handleSubmit} noValidate>
        <textarea
          rows={2}
          maxLength={500}
          aria-label="Kalimat presensi untuk AI"
          placeholder="Contoh: Catat Raka Pratama NIM 2301010099 hari ini izin karena acara keluarga"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          disabled={loading}
        />
        <div className="ai-actions">
          <span className="ai-counter">{teks.length}/500 karakter</span>
          <button
            type="submit"
            className="btn-ai"
            disabled={!sudahLogin || loading}
          >
            {loading ? 'Memproses AI...' : 'Buat Draf dengan AI'}
          </button>
        </div>
      </form>

      {!sudahLogin && (
        <p className="ai-hint">
          Silakan login terlebih dahulu di atas untuk mengaktifkan fitur AI,
          atau isi form manual di bawah.
        </p>
      )}

      {error && (
        <div className="ai-error" role="alert">
          <strong>Peringatan AI:</strong> {error}
        </div>
      )}

      {hasilTerakhir && (
        <div className="ai-result-json" role="status">
          <strong>Output AI ternormalisasi:</strong>{' '}
          <code>{JSON.stringify(hasilTerakhir)}</code>
        </div>
      )}

      {infoNormalisasi.length > 0 && (
        <div className="ai-warning" role="status">
          <strong>Normalisasi Output AI Diterapkan:</strong>
          <ul>
            {infoNormalisasi.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
})

export default AiPresensiComposer
