import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { AppError } from '../middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 4,
  },
});

/**
 * Inspects file magic bytes (not filename or MIME header) to permit only JPEG, PNG, or WEBP.
 */
export function detectImageExtension(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }

  return null;
}

/**
 * Saves a magic-byte verified image into a restricted upload subfolder with a random UUID name.
 */
export async function saveSafeImage(buffer, subdir) {
  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw new AppError(
      400,
      'Invalid image file. Only genuine JPG, PNG, or WEBP images are allowed.',
      'INVALID_IMAGE_BYTES'
    );
  }

  const safeSubdir = subdir.replace(/[^a-z0-9_-]/gi, '');
  const targetDir = path.resolve(UPLOADS_ROOT, safeSubdir);
  if (!targetDir.startsWith(UPLOADS_ROOT)) {
    throw new AppError(400, 'Invalid upload directory', 'INVALID_PATH');
  }

  await fs.mkdir(targetDir, { recursive: true });
  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(targetDir, filename);
  await fs.writeFile(fullPath, buffer, { mode: 0o644 });

  return `/uploads/${safeSubdir}/${filename}`;
}

/**
 * Safely deletes an existing local upload while blocking any path traversal.
 */
export async function removeSafeLocalUpload(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const rel = publicPath.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOADS_ROOT, rel);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) return;
  try {
    await fs.unlink(resolved);
  } catch {
    // File may not exist; ignore cleanly
  }
}
