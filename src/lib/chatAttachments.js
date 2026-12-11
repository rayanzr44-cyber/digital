const MAX_BYTES = 3 * 1024 * 1024; // 3MB
const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((b64.length * 3) / 4);
}

function compressImageDataUrl(sourceDataUrl, maxDimension = 1600, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('Failed to process image'));
    img.src = sourceDataUrl;
  });
}

/**
 * Validates MIME type and size (<= 3MB), compressing large images client-side
 * before returning a serverless-ready Base64 attachment object.
 */
export async function prepareChatAttachment(file, messages = {}) {
  const invalidTypeMsg =
    messages.invalidFileType ||
    'Only PNG, JPEG, WEBP images and PDF files are allowed.';
  const tooLargeMsg =
    messages.fileTooLarge || 'File size must not exceed 3MB.';

  if (!file || !ALLOWED_TYPES.has(file.type)) {
    throw new Error(invalidTypeMsg);
  }

  if (file.type === 'application/pdf') {
    if (file.size > MAX_BYTES) {
      throw new Error(tooLargeMsg);
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (estimateDataUrlBytes(dataUrl) > MAX_BYTES) {
      throw new Error(tooLargeMsg);
    }
    return {
      attachmentData: dataUrl,
      attachmentName: file.name || 'document.pdf',
      attachmentType: 'pdf',
    };
  }

  // Image handling (PNG / JPEG / WEBP) with automatic client-side compression if large
  let dataUrl = await readFileAsDataUrl(file);
  if (file.size > 1.4 * 1024 * 1024 || estimateDataUrlBytes(dataUrl) > MAX_BYTES) {
    dataUrl = await compressImageDataUrl(dataUrl, 1600, 0.82);
  }
  if (estimateDataUrlBytes(dataUrl) > MAX_BYTES) {
    dataUrl = await compressImageDataUrl(dataUrl, 1200, 0.72);
  }
  if (estimateDataUrlBytes(dataUrl) > MAX_BYTES) {
    throw new Error(tooLargeMsg);
  }

  return {
    attachmentData: dataUrl,
    attachmentName: file.name || 'image.jpg',
    attachmentType: 'image',
  };
}
