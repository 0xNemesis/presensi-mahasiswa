import { memo, useMemo } from 'react'
import { hitungRingkasanPresensi } from '../utils/presensiUtils'

const RingkasanPresensi = memo(function RingkasanPresensi({ daftar }) {
  const ringkasan = useMemo(() => hitungRingkasanPresensi(daftar), [daftar])

  return (
    <section className="ringkasan" aria-label="Ringkasan presensi">
      <p>Total: {ringkasan.total}</p>
      <p>Hadir: {ringkasan.hadir} ({ringkasan.persentaseHadir}%)</p>
      <p>Izin: {ringkasan.izin}</p>
      <p>Sakit: {ringkasan.sakit}</p>
      <p>Alpha: {ringkasan.alpha}</p>
    </section>
  )
})

export default RingkasanPresensi
