import { memo } from 'react'

const KartuMahasiswa = memo(function KartuMahasiswa({ nama, nim, status }) {
  return (
    <article className="kartu">
      <div>
        <h2>{nama}</h2>
        <p>NIM: {nim}</p>
      </div>
      <span className={`status status-${status.toLowerCase()}`}>{status}</span>
    </article>
  )
})

export default KartuMahasiswa
