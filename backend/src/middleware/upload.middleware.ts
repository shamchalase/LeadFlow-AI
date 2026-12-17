import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { generateSecureToken } from '../utils/crypto';

const ensureUploadDir = (subDir: string): string => {
  const fullPath = path.resolve(process.cwd(), env.uploadDir, subDir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
  return fullPath;
};

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, ensureUploadDir('logos'));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${generateSecureToken(8)}${ext}`);
  },
});

export const logoUpload = multer({
  storage: imageStorage,
  limits: { fileSize: env.maxUploadSizeMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only PNG, JPEG, WEBP, and SVG logos are allowed'));
    }
    cb(null, true);
  },
});

export const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadSizeMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (!isCsv) {
      return cb(new ApiError(400, 'Only CSV files are allowed'));
    }
    cb(null, true);
  },
});
