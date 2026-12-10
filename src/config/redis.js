// File: src/config/redis.js
// Fungsi: Mengelola inisialisasi dan koneksi ke Redis Server

const { createClient } = require('redis');
const config = require('./config');

const client = createClient({
  url: config.REDIS_URL,
  socket: {
    // Backoff bertahap agar tidak membanjiri log jika Redis belum menyala
    reconnectStrategy: (retries) => Math.min(retries * 500, 5000),
  },
});

client.on('error', (err) => {
  console.error('[REDIS ERROR]', err.message || err.code || 'Koneksi Redis bermasalah');
});
client.on('connect', () => console.log('[REDIS] Terhubung ke Redis Server'));

(async () => {
  try {
    await client.connect();
  } catch (err) {
    console.error('[REDIS CONNECT ERROR]', err.message || err.code || 'Gagal terhubung ke Redis');
  }
})();

module.exports = client;
