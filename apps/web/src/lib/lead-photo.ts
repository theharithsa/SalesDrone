// Re-encode the centre square. The original file, filename and EXIF location
// never leave the browser when the user selects the lead photo category.
export async function prepareLeadPhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('Choose a JPEG, PNG or WebP photo.');
  const image = await createImageBitmap(file);
  try {
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx || !side) throw Error('Choose a readable photo.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88),
    );
    if (!blob || blob.type !== 'image/jpeg')
      throw Error('Could not prepare this photo. Try a JPEG.');
    return new File([blob], 'lead-photo.jpg', { type: blob.type });
  } finally {
    image.close();
  }
}
