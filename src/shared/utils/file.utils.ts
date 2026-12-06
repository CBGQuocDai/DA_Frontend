export const isPdfFile = (file: File) =>
  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

export const isImageFile = (file: File) => file.type.startsWith('image/');

/**
 * Thu nhỏ ảnh về cạnh dài tối đa `maxSide` px và nén sang WebP trước khi upload.
 * Ảnh gốc từ máy ảnh hoặc AI thường nặng vài MB, trong khi avatar chỉ hiển thị vài chục px.
 * Trả lại file gốc nếu trình duyệt không nén được hoặc bản nén không nhẹ hơn.
 */
export const shrinkImage = async (file: File, maxSide = 512, quality = 0.85): Promise<File> => {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    // Trình duyệt không hỗ trợ WebP sẽ trả về PNG: khi đó giữ file gốc
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch {
    return file;
  }
};

/** Đọc thời lượng (giây) của file audio bằng cách cho trình duyệt nạp metadata của nó. */
export const getAudioDuration = (file: File): Promise<number> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const settle = (duration?: number) => {
      URL.revokeObjectURL(url);
      if (duration && Number.isFinite(duration)) resolve(duration);
      else reject(new Error('Không đọc được thời lượng của file audio'));
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => settle(audio.duration);
    audio.onerror = () => settle();
    audio.src = url;
  });
