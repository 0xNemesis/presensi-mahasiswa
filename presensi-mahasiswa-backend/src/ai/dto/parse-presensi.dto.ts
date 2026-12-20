import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Pintu A (Validasi Input pengguna -> sistem):
 * Membatasi tipe dan panjang teks sebelum dikirim ke model AI (mitigasi API4 & LLM10).
 */
export class ParsePresensiDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Teks harus berupa string' })
  @MinLength(3, { message: 'Teks minimal 3 karakter' })
  @MaxLength(500, { message: 'Teks maksimal 500 karakter' })
  text: string;
}
