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

let connectPromise = null;

const startConnect = () => {
  if (client.isReady) return Promise.resolve();
  if (!connectPromise) {
    connectPromise = client
      .connect()
      .catch((err) => {
        console.error('[REDIS CONNECT ERROR]', err.message || err.code || 'Gagal terhubung ke Redis');
      })
      .finally(() => {
        connectPromise = null;
      });
  }
  return connectPromise;
};

/**
 * Menunggu handshake koneksi awal Redis selesai (mencegah race condition saat cold start serverless).
 * @param {number} timeoutMs
 * @returns {Promise<boolean>}
 */
client.ensureReady = async (timeoutMs = 3000) => {
  if (client.isReady) return true;
  if (!connectPromise) return false;

  let timer;
  try {
    await Promise.race([
      connectPromise,
      new Promise((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
        if (timer.unref) timer.unref();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }

  return client.isReady;
};

startConnect();

module.exports = client;
