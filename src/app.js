// File: src/app.js
// Fungsi: Menggabungkan middleware rate limiter dan rute aplikasi

const express = require('express');
const weatherRoutes = require('./routes/weatherRoutes');
const rateLimiter = require('./middleware/rateLimiter');

const app = express();

app.use(express.json());

// Pasang Rate Limiter secara global sebelum definisi route
app.use(rateLimiter);

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Weather API is running',
  });
});

app.use('/weather', weatherRoutes);

module.exports = app;
