const RAW_API_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '')

if (!RAW_API_URL) {
  console.error(
    'VITE_API_URL belum dikonfigurasi saat build production. Atur di dashboard Vercel lalu redeploy.',
  )
}

const API_BASE_URL = (RAW_API_URL || 'http://localhost:3000').replace(
  /\/+$/,
  '',
)

async function parseErrorMessage(response, fallbackMessage) {
  try {
    const data = await response.json()
    if (Array.isArray(data?.message)) {
      return data.message.join('. ')
    }
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message
    }
  } catch {
    // Abaikan jika body bukan JSON
  }
  return fallbackMessage
}

export async function loginDosen({ username, password }) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!response.ok) {
    const msg = await parseErrorMessage(
      response,
      'Login gagal, periksa username dan password Anda.',
    )
    const err = new Error(msg)
    err.status = response.status
    throw err
  }

  return response.json()
}

export async function fetchStudents() {
  const response = await fetch(`${API_BASE_URL}/students`)
  if (!response.ok) {
    throw new Error('Gagal memuat data mahasiswa dari server.')
  }
  return response.json()
}

export async function createStudent({ nama, nim, status }) {
  const response = await fetch(`${API_BASE_URL}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama, nim, status }),
  })

  if (!response.ok) {
    const msg = await parseErrorMessage(
      response,
      'Gagal menyimpan data mahasiswa ke server.',
    )
    const err = new Error(msg)
    err.status = response.status
    throw err
  }

  return response.json()
}

/**
 * Memanggil backend proxy POST /ai/parse-presensi (pola BFF).
 * Frontend TIDAK PERNAH menyimpan atau mengirim API key AI.
 */
export async function parsePresensiWithAI(text, token) {
  const response = await fetch(`${API_BASE_URL}/ai/parse-presensi`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ text }),
  })

  if (!response.ok) {
    const fallbackByStatus =
      response.status === 401
        ? 'Silakan login kembali'
        : response.status === 429
          ? 'Terlalu banyak permintaan, coba lagi sebentar'
          : response.status === 400
            ? 'Teks minimal 3 dan maksimal 500 karakter'
            : 'Layanan AI sedang bermasalah, silakan isi form presensi secara manual.'

    const msg = await parseErrorMessage(response, fallbackByStatus)
    const err = new Error(msg)
    err.status = response.status
    throw err
  }

  return response.json()
}
