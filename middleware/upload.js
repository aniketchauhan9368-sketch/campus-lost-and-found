const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const AppError = require('../utils/AppError');
const { MAX_IMAGE_SIZE } = require('../config/constants');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // random file name so users cannot overwrite each other's files
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + TYPES[file.mimetype])
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!TYPES[file.mimetype]) return cb(new AppError(400, 'Only JPG, PNG, WEBP or GIF images are allowed.'));
    cb(null, true);
  }
});

// Checks the first bytes of the file to make sure it is really an image.
function looksLikeImage(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.slice(0, 4).toString('hex') === '89504e47';
  const isGif = buf.slice(0, 3).toString() === 'GIF';
  const isWebp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  return isJpg || isPng || isGif || isWebp;
}

function uploadImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(new AppError(400, 'Image is too large. Maximum size is 3 MB.'));
      if (err instanceof multer.MulterError) return next(new AppError(400, 'Image upload failed: ' + err.message));
      return next(err);
    }
    if (req.file && !looksLikeImage(req.file.path)) {
      fs.unlink(req.file.path, () => {});
      req.file = undefined;
      return next(new AppError(400, 'The uploaded file is not a valid image.'));
    }
    next();
  });
}

module.exports = { uploadImage };
