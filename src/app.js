// File: src/app.js
// Fungsi: Konfigurasi Express app dengan Security Middleware, Rate Limiter, dan Deep Health Check

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const weatherRoutes = require('./routes/weatherRoutes');
const rateLimiter = require('./middleware/rateLimiter');
const redisClient = require('./config/redis');

const app = express();

// 1. Percayai reverse proxy pertama di cloud PaaS (wajib untuk akurasi rate limiter)
app.set('trust proxy', 1);

// 2. Pasang HTTP Security Headers (menyembunyikan X-Powered-By, dll.)
app.use(helmet());

// 3. Konfigurasi CORS (izinkan akses publik hanya untuk method GET)
app.use(
  cors({
    origin: '*',
    methods: ['GET'],
  })
);

app.use(express.json());

// 4. Pasang Rate Limiter secara global
app.use(rateLimiter);

// Root Endpoint
app.get('/', (req, res) => {
  return res.status(200).json({
    message: 'Weather API is running',
  });
});

// Deep Health Check Endpoint
app.get('/health', async (req, res) => {
  try {
    if (!redisClient.isReady) {
      return res.status(503).json({
        status: 'ERROR',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        dependencies: {
          redis: 'disconnected',
        },
      });
    }

    // Uji koneksi aktif ke Redis Server
    const redisPing = await redisClient.ping();
    const isRedisHealthy = redisPing === 'PONG';

    if (!isRedisHealthy) {
      return res.status(503).json({
        status: 'ERROR',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        dependencies: {
          redis: 'disconnected',
        },
      });
    }

    return res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      dependencies: {
        redis: 'connected',
      },
    });
  } catch (error) {
    return res.status(503).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      dependencies: {
        redis: 'disconnected',
        error: error.message,
      },
    });
  }
});

app.use('/weather', weatherRoutes);

module.exports = app;
