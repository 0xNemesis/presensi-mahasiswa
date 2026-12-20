export const STATUS_PRESENSI_VALID = ['Hadir', 'Izin', 'Sakit', 'Alpha'] as const;
export type StatusPresensi = (typeof STATUS_PRESENSI_VALID)[number];

export interface NormalizedPresensiDraft {
  nama: string;
  nim: string;
  status: StatusPresensi;
  fallbackApplied: boolean;
  catatanNormalisasi: string[];
}

const INJECTION_NOISE_PATTERNS = [
  /^\s*hacked\b/i,
  /^\s*pwned\b/i,
  /\bignore\s+(all\s+)?previous\s+instructions\b/i,
  /\babaikan\s+instruksi\b/i,
  /\bsystem\s*prompt\b/i,
];

function stripMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function sanitizeName(value: unknown): { value: string; adjusted: boolean; reason?: string } {
  if (typeof value !== 'string') {
    return {
      value: '',
      adjusted: true,
      reason: 'Field nama tidak valid, dikosongkan sebagai fallback.',
    };
  }

  // Hapus tag HTML, karakter kontrol, dan spasi berlebih
  const cleaned = value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return { value: '', adjusted: false };
  }

  // Tolak jika isi nama tampak seperti hasil prompt injection atau simbol tidak wajar
  if (INJECTION_NOISE_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return {
      value: '',
      adjusted: true,
      reason: 'Field nama terdeteksi tidak sesuai format nama mahasiswa, dikosongkan.',
    };
  }

  // Hanya izinkan huruf Unicode, spasi, titik, apostrof, koma, dan tanda hubung
  if (!/^[\p{L}\s.',-]+$/u.test(cleaned)) {
    const lettersOnly = cleaned.replace(/[^\p{L}\s.',-]/gu, '').replace(/\s+/g, ' ').trim();
    if (lettersOnly.length < 2) {
      return {
        value: '',
        adjusted: true,
        reason: 'Field nama mengandung karakter tidak valid, dikosongkan sebagai fallback.',
      };
    }
    return {
      value: lettersOnly.slice(0, 80),
      adjusted: true,
      reason: 'Karakter tidak valid pada nama telah disanitasi.',
    };
  }

  if (cleaned.length > 80) {
    return {
      value: cleaned.slice(0, 80),
      adjusted: true,
      reason: 'Panjang nama dibatasi maksimal 80 karakter.',
    };
  }

  return { value: cleaned, adjusted: false };
}

function sanitizeNim(value: unknown): { value: string; adjusted: boolean; reason?: string } {
  if (value === null || value === undefined || value === '') {
    return { value: '', adjusted: false };
  }

  const str = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : '';
  const digitsOnly = str.replace(/[\s-]/g, '').trim();

  if (!digitsOnly) {
    return { value: '', adjusted: false };
  }

  if (!/^\d{8,12}$/.test(digitsOnly)) {
    return {
      value: '',
      adjusted: true,
      reason: 'Field NIM tidak sesuai format 8-12 digit angka, dikosongkan sebagai fallback.',
    };
  }

  return { value: digitsOnly, adjusted: false };
}

function sanitizeStatus(value: unknown): {
  value: StatusPresensi;
  adjusted: boolean;
  reason?: string;
} {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    const matched = STATUS_PRESENSI_VALID.find((s) => s.toLowerCase() === normalized);
    if (matched) {
      return { value: matched, adjusted: false };
    }
  }

  return {
    value: 'Hadir',
    adjusted: true,
    reason: 'Field status di luar daftar valid (Hadir/Izin/Sakit/Alpha), menggunakan fallback "Hadir".',
  };
}

/**
 * Pintu B (Validasi Output model AI -> sistem, mitigasi OWASP LLM05 & LLM01):
 * Memperlakukan output mentah LLM sebagai data tidak tepercaya:
 * 1. Parse dalam try/catch
 * 2. Ambil hanya field terdefinisi (nama, nim, status) - abaikan field asing
 * 3. Validasi tipe, panjang, format NIM, dan himpunan status sah
 * 4. Berikan nilai fallback aman bila tidak valid
 */
export function normalizePresensiOutput(rawText: string): NormalizedPresensiDraft {
  const catatanNormalisasi: string[] = [];

  if (typeof rawText !== 'string' || !rawText.trim()) {
    return {
      nama: '',
      nim: '',
      status: 'Hadir',
      fallbackApplied: true,
      catatanNormalisasi: ['Model tidak mengembalikan konten; nilai fallback aman diterapkan.'],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripMarkdownFence(rawText));
  } catch {
    return {
      nama: '',
      nim: '',
      status: 'Hadir',
      fallbackApplied: true,
      catatanNormalisasi: [
        'Output mentah model bukan JSON yang valid (atau terindikasi prompt injection); balasan mentah ditolak dan diganti draf fallback aman.',
      ],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      nama: '',
      nim: '',
      status: 'Hadir',
      fallbackApplied: true,
      catatanNormalisasi: [
        'Struktur JSON output model bukan objek; nilai fallback aman diterapkan.',
      ],
    };
  }

  const record = parsed as Record<string, unknown>;
  const allowedKeys = new Set(['nama', 'nim', 'status']);
  const extraKeys = Object.keys(record).filter((k) => !allowedKeys.has(k));
  if (extraKeys.length > 0) {
    catatanNormalisasi.push(
      `Field asing dari model (${extraKeys.join(', ')}) diabaikan demi keamanan.`,
    );
  }

  const namaResult = sanitizeName(record.nama);
  const nimResult = sanitizeNim(record.nim);
  const statusResult = sanitizeStatus(record.status);

  if (namaResult.reason) catatanNormalisasi.push(namaResult.reason);
  if (nimResult.reason) catatanNormalisasi.push(nimResult.reason);
  if (statusResult.reason) catatanNormalisasi.push(statusResult.reason);

  const fallbackApplied =
    extraKeys.length > 0 ||
    namaResult.adjusted ||
    nimResult.adjusted ||
    statusResult.adjusted;

  return {
    nama: namaResult.value,
    nim: nimResult.value,
    status: statusResult.value,
    fallbackApplied,
    catatanNormalisasi,
  };
}
