// File: src/controllers/weatherController.js
// Fungsi: Memvalidasi input, memanggil weatherService, mengatur header X-Cache,
//         dan menangani berbagai skenario error dengan HTTP status code yang sesuai.

const weatherService = require('../services/weatherService');

/**
 * Memvalidasi format nama kota (2-100 karakter; hanya huruf, spasi, titik, dan tanda hubung).
 * @param {string} city
 * @returns {boolean}
 */
const isValidCityName = (city) => {
  if (!city || typeof city !== 'string') return false;

  const trimmedCity = city.trim();
  if (trimmedCity.length < 2 || trimmedCity.length > 100) return false;

  // Hanya mengizinkan huruf (termasuk aksen Unicode), spasi, tanda hubung, dan titik,
  // serta memastikan minimal ada 1 karakter huruf.
  const cityRegex = /^[\p{L}\s\-.]+$/u;
  return cityRegex.test(trimmedCity) && /\p{L}/u.test(trimmedCity);
};

/**
 * Handler endpoint GET /weather/:city.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const getWeather = async (req, res) => {
  try {
    const { city } = req.params;

    // 1. Jalankan Validasi Input
    if (!isValidCityName(city)) {
      return res.status(400).json({
        error: true,
        message: 'Format nama kota tidak valid. Hanya huruf, spasi, titik, dan tanda hubung yang diperbolehkan.',
      });
    }

    // 2. Jika valid, panggil Weather Service
    const { isCache, data } = await weatherService.fetchWeatherData(city);

    // Tambahkan custom header untuk melacak status caching
    res.setHeader('X-Cache', isCache ? 'HIT' : 'MISS');

    return res.status(200).json(data);
  } catch (error) {
    console.error(`[ERROR LOG] ${new Date().toISOString()} - ${error.message}`);

    // 1. Error berasal dari respons API Pihak Ketiga (Axios Error Response)
    if (error.response) {
      const status = error.response.status;

      if (status === 400 || status === 404) {
        return res.status(404).json({
          error: true,
          message: `Kota '${req.params.city}' tidak ditemukan`,
        });
      }

      if (status === 401) {
        return res.status(500).json({
          error: true,
          message: 'Konfigurasi API Key server bermasalah',
        });
      }

      return res.status(status).json({
        error: true,
        message: 'Terjadi kesalahan pada layanan cuaca pihak ketiga',
      });
    }

    // 2. Request terkirim namun tidak ada respons dari API pihak ketiga
    if (error.request) {
      return res.status(502).json({
        error: true,
        message: 'Layanan cuaca pihak ketiga tidak merespons',
      });
    }

    // 3. Error internal aplikasi kita
    return res.status(500).json({
      error: true,
      message: 'Terjadi kesalahan internal pada server',
    });
  }
};

module.exports = {
  getWeather,
};
