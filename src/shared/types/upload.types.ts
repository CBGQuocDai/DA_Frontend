// Kiểu dữ liệu upload file (UploadController)

/**
 * Loại file backend chấp nhận: PDF ≤ 100MB, IMAGE (jpg/png/webp) ≤ 2MB,
 * AUDIO (mp3/wav, audio chương) ≤ 100MB, VOICE_SAMPLE (mp3/wav, giọng mẫu) ≤ 5MB.
 */
export type UploadType = 'PDF' | 'IMAGE' | 'AUDIO' | 'VOICE_SAMPLE';

export interface UploadUrlResponse {
  uploadUrl: string;
  filePath: string;
  /** Phải gửi đúng nguyên văn vì chữ ký của URL bao gồm cả các header này */
  headers: Record<string, string>;
}
