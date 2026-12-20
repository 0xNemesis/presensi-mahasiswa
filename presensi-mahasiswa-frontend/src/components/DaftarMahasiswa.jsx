import { memo } from 'react'
import KartuMahasiswa from './KartuMahasiswa'

const DaftarMahasiswa = memo(function DaftarMahasiswa({
  daftar,
  totalTerfilter,
  bisaMuatLagi,
  onMuatLebihBanyak,
}) {
  if (daftar.length === 0) {
    return <p className="kosong">Belum ada data mahasiswa</p>
  }

  return (
    <section aria-label="Daftar mahasiswa">
      <p className="info-halaman">
        Menampilkan {daftar.length} dari {totalTerfilter} mahasiswa
      </p>
      <div className="daftar">
        {daftar.map((m) => (
          <KartuMahasiswa
            key={m.id}
            nama={m.nama}
            nim={m.nim}
            status={m.status}
          />
        ))}
      </div>
      {bisaMuatLagi && (
        <div className="aksi-pagination">
          <button
            type="button"
            className="btn-load-more"
            onClick={onMuatLebihBanyak}
          >
            Muat Lebih Banyak
          </button>
        </div>
      )}
    </section>
  )
})

export default DaftarMahasiswa
