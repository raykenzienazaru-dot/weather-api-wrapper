// File: src/services/weatherService.js
// Fungsi: Mengambil data cuaca dengan prioritas Redis Cache (TTL),
//         memanggil Visual Crossing API saat Cache Miss, dan mentransformasi respons.

const axios = require('axios');
const config = require('../config/config');
const redisClient = require('../config/redis');

const VISUAL_CROSSING_BASE_URL =
  'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline';

/**
 * Mengambil data cuaca terkini untuk kota tertentu dengan dukungan Redis Cache & TTL.
 * @param {string} city - Nama kota atau lokasi yang diminta client.
 * @returns {Promise<{isCache: boolean, data: {city: string, temperature: number, condition: string, humidity: number, windSpeed: number, description: string | null}}>}
 */
const fetchWeatherData = async (city) => {
  if (!city || typeof city !== 'string' || !city.trim()) {
    throw new Error('Nama kota wajib diisi');
  }

  const cleanCity = city.trim();
  const normalizedCity = cleanCity.toLowerCase();
  const cacheKey = `weather:${normalizedCity}`;

  const isRedisReady = await redisClient.ensureReady();

  // 1. Cek apakah data tersedia di Redis (jika koneksi Redis aktif)
  if (isRedisReady) {
    try {
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        console.log(`[CACHE HIT] Mengambil data '${cleanCity}' dari Redis Cache`);
        return {
          isCache: true,
          data: JSON.parse(cachedData),
        };
      }
    } catch (redisErr) {
      console.error('[REDIS READ ERROR]', redisErr.message || redisErr.code);
    }
  }

  // 2. Cache Miss: Panggil Visual Crossing API
  if (!config.WEATHER_API_KEY) {
    throw new Error('WEATHER_API_KEY belum dikonfigurasi pada file .env');
  }

  console.log(`[CACHE MISS] Mengambil data '${cleanCity}' dari Visual Crossing API`);
  const url = `${VISUAL_CROSSING_BASE_URL}/${encodeURIComponent(cleanCity)}?unitGroup=metric&key=${encodeURIComponent(config.WEATHER_API_KEY)}&contentType=json`;

  const response = await axios.get(url);
  const rawData = response.data;

  // Pastikan properti currentConditions tersedia sebelum dibaca
  if (!rawData || !rawData.currentConditions) {
    throw new Error('Data currentConditions tidak tersedia dari provider cuaca');
  }

  const current = rawData.currentConditions;

  const transformedData = {
    city: rawData.address || rawData.resolvedAddress || cleanCity,
    temperature: current.temp,
    condition: current.conditions,
    humidity: current.humidity,
    windSpeed: current.windspeed,
    description: rawData.description || null,
  };

  // 3. Simpan ke Redis dengan durasi kadaluwarsa (TTL) dalam detik
  if (isRedisReady || redisClient.isReady) {
    try {
      await redisClient.set(cacheKey, JSON.stringify(transformedData), {
        EX: config.CACHE_TTL,
      });
      console.log(`[REDIS] Data '${cacheKey}' disimpan dengan TTL: ${config.CACHE_TTL} detik`);
    } catch (redisErr) {
      console.error('[REDIS WRITE ERROR]', redisErr.message || redisErr.code);
    }
  }

  return {
    isCache: false,
    data: transformedData,
  };
};

module.exports = {
  fetchWeatherData,
};
