/**
 * Profile photo prepared in the browser: square crop from the centre, resized to `size` px
 * and compressed (WebP, or JPEG where the browser cannot encode WebP). Respects EXIF rotation.
 */
export async function squareImage(file: Blob, size = 512): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('NOT_AN_IMAGE');
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('NOT_AN_IMAGE');
  });
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(size, side);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('NOT_AN_IMAGE');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close?.();
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  if (webp && webp.type === 'image/webp') return webp;
  const jpeg = await encode('image/jpeg');
  if (!jpeg) throw new Error('NOT_AN_IMAGE');
  return jpeg;
}
