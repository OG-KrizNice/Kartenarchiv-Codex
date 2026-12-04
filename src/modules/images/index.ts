export async function prepareImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 25 * 1024 * 1024) {
    throw new Error('Bitte wähle JPEG, PNG oder WebP mit höchstens 25 MB pro Bild.')
  }
  const bitmap = await createImageBitmap(file)
  try {
    const portrait = bitmap.height > bitmap.width
    const scale = Math.min(1, (portrait ? 1080 : 1920) / bitmap.width, (portrait ? 1920 : 1080) / bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Das Bild konnte nicht verarbeitet werden.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(image => image ? resolve(image) : reject(new Error('Das Bild konnte nicht gespeichert werden.')), file.type, .88))
    const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
    return { name: file.name.replace(/\.[^.]+$/, '') + '.' + extension, blob }
  } finally {
    bitmap.close()
  }
}

