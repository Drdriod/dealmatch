// Re-draws a photo before it is uploaded so hidden camera data (GPS position, phone model, time)
// is not stored with it. Drawing to a canvas keeps only the pixels. If the browser cannot
// decode the file (HEIC on most browsers, or a very old browser) the original is uploaded as it
// was, so an upload never fails because of this step.
const CLEANABLE = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SIDE = 4096

export function shouldClean(file) {
  return Boolean(file && typeof file.type === 'string' && CLEANABLE.has(file.type))
}

// Returns the size to draw at: never larger than MAX_SIDE on the long edge, never scaled up.
export function targetSize(width, height, maxSide = MAX_SIDE) {
  const longest = Math.max(width, height)
  if (!longest || longest <= maxSide) return { width, height }
  const k = maxSide / longest
  return { width: Math.round(width * k), height: Math.round(height * k) }
}

export async function stripImageMetadata(file) {
  if (!shouldClean(file) || typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const { width, height } = targetSize(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, file.type, 0.92))
    if (!blob) return file
    return new File([blob], file.name, { type: file.type, lastModified: Date.now() })
  } catch {
    return file
  }
}
