// File: src/middleware/rateLimiter.js
// Fungsi: Membatasi jumlah request per IP untuk mencegah abuse

const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 Menit
  max: Number(process.env.RATE_LIMIT_MAX) || 100, // Batas maksimal 100 request per IP dalam 15 menit
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: true,
      message: 'Terlalu banyak permintaan dari IP ini. Silakan coba lagi setelah 15 menit.',
    });
  },
});

module.exports = limiter;
