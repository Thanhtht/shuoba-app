// E02-REQ-20, 21: only JPG and PNG go into notes, shrunk for phone screens before they are stored.
export const MAX_IMAGE_WIDTH = 1280;
/** The storage bucket refuses files over 2 MB; the website checks first so the teacher gets a clear message. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type NoteImageErrorKind = 'type' | 'size' | 'unreadable';

export class NoteImageError extends Error {
  constructor(public readonly kind: NoteImageErrorKind) {
    super(kind);
  }
}

/** `jpg` or `png` for an allowed file, otherwise null (E02-REQ-21). The browser's file type wins over the name. */
export function noteImageExtension(file: { type: string; name: string }): 'jpg' | 'png' | null {
  const type = file.type.toLowerCase();
  if (type === 'image/jpeg') return 'jpg';
  if (type === 'image/png') return 'png';
  if (type !== '') return null;
  const name = file.name.toLowerCase();
  if (/\.(jpe?g)$/.test(name)) return 'jpg';
  if (name.endsWith('.png')) return 'png';
  return null;
}

/** The size an image of `width` x `height` shrinks to so it is at most MAX_IMAGE_WIDTH wide. */
export function shrunkSize(width: number, height: number): { width: number; height: number } {
  if (width <= MAX_IMAGE_WIDTH) return { width, height };
  const scale = MAX_IMAGE_WIDTH / width;
  return { width: MAX_IMAGE_WIDTH, height: Math.max(1, Math.round(height * scale)) };
}

/** Shrinks the picture with the browser's own canvas (E02-REQ-20). Throws NoteImageError. */
export async function prepareNoteImage(file: File): Promise<{ blob: Blob; extension: 'jpg' | 'png' }> {
  const extension = noteImageExtension(file);
  if (!extension) throw new NoteImageError('type');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new NoteImageError('unreadable');
  }
  const { width, height } = shrunkSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new NoteImageError('unreadable');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const type = extension === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  if (!blob) throw new NoteImageError('unreadable');
  if (blob.size > MAX_IMAGE_BYTES) throw new NoteImageError('size');
  return { blob, extension };
}
