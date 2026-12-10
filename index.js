// File: index.js
// Fungsi: Entry point server dengan dukungan Graceful Shutdown

const app = require('./src/app');
const config = require('./src/config/config');
const redisClient = require('./src/config/redis');

const server = app.listen(config.PORT, () => {
  console.log(`[SERVER] Server berjalan di http://localhost:${config.PORT}`);
});

let isShuttingDown = false;

/**
 * Menutup server HTTP dan koneksi Redis secara aman saat menerima sinyal terminasi OS.
 * @param {string} signal
 */
const gracefulShutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[SHUTDOWN] Menerima sinyal ${signal}. Memulai graceful shutdown...`);

  // Pengaman: Paksa berhenti jika proses shutdown memakan waktu lebih dari 10 detik
  const forceTimer = setTimeout(() => {
    console.error('[SHUTDOWN] Batas waktu habis, memaksa keluar...');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  // 1. Hentikan penerimaan request baru & tunggu request aktif selesai
  server.close(async () => {
    console.log('[SERVER] Server HTTP berhasil ditutup.');

    try {
      // 2. Tutup koneksi Redis dengan aman
      if (redisClient.isOpen) {
        if (redisClient.isReady) {
          await redisClient.quit();
        } else {
          await redisClient.destroy();
        }
        console.log('[REDIS] Koneksi Redis berhasil ditutup.');
      }
      process.exit(0);
    } catch (error) {
      console.error('[SHUTDOWN ERROR] Gagal menutup koneksi Redis:', error.message);
      process.exit(1);
    }
  });
};

// Dengarkan sinyal penghentian dari terminal lokal maupun cloud PaaS
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
