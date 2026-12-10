# Weather API Wrapper Service

Penyedia layanan API Wrapper cuaca berbasis Node.js dan Express.js yang terintegrasi dengan Visual Crossing Weather API, dilengkapi sistem in-memory caching Redis dengan TTL, rate limiting, validasi input, security headers, deep health check, dan graceful shutdown.

## Live Deployment

*(Perbarui tautan di bawah setelah Anda melakukan deployment ke Render pada Tahap 25 & 30)*

- **Base URL:** `https://weather-api-wrapper-xxxx.onrender.com`
- **Health Check:** `https://weather-api-wrapper-xxxx.onrender.com/health`
- **Sample Weather Endpoint:** `https://weather-api-wrapper-xxxx.onrender.com/weather/Jakarta`

## Fitur Utama

- **Weather Data Wrapping:** Mengambil data cuaca aktual dari Visual Crossing API dan mentransformasi format respons menjadi JSON ringkas (`city`, `temperature`, `condition`, `humidity`, `windSpeed`, `description`).
- **In-Memory Caching (Redis):** Mengoptimalkan performa respons dan menghemat kuota panggilan API eksternal dengan TTL 12 jam (`43200` detik).
- **Cache Status Header:** Menyertakan custom HTTP header `X-Cache` (`HIT` / `MISS`) untuk transparansi status caching.
- **Security Hardening & Rate Limiting:** Menggunakan `helmet`, kebijakan `cors` khusus method `GET`, konfigurasi `trust proxy`, serta pembatasan frekuensi request hingga `100` request per `15` menit per IP (`express-rate-limit`).
- **Defensive Input Validation:** Menolak format nama kota yang tidak valid dengan status `400 Bad Request` di layer controller sebelum menyentuh service.
- **Comprehensive Error Handling:** Penanganan error terstruktur (`400`, `404`, `429`, `500`, `502`, `503`) dalam format JSON seragam.
- **Observability & Lifecycle:** Endpoint `GET /health` dengan pengecekan koneksi Redis aktif (`PING`) serta dukungan **Graceful Shutdown** (`SIGINT` / `SIGTERM`).

## Tech Stack

- **Runtime:** Node.js (`>=18.0.0`)
- **Framework:** Express.js
- **HTTP Client:** Axios
- **In-Memory Store:** Redis (Docker lokal / Upstash Cloud TLS)
- **Rate Limiter:** `express-rate-limit`
- **Security:** `helmet`, `cors`
- **Config Management:** `dotenv`

## Prasyarat Sistem

- Node.js (`v18+`)
- Docker Desktop (untuk menjalankan Redis lokal) atau akun Upstash Cloud Redis
- Git

## Panduan Instalasi Lokal

1. **Clone Repositori:**
   ```bash
   git clone https://github.com/USERNAME_KAMU/weather-api-wrapper.git
   cd weather-api-wrapper
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Jalankan Redis Container:**
   ```bash
   docker run -d --name redis-weather -p 6379:6379 redis:alpine
   ```

4. **Konfigurasi Environment Variables:**
   Buat file `.env` di root folder dan sesuaikan nilainya berdasarkan `.env.example`:
   ```env
   PORT=3000
   WEATHER_API_KEY=your_visual_crossing_api_key_here
   REDIS_URL=redis://localhost:6379
   CACHE_TTL=43200
   ```

5. **Jalankan Application Server:**
   ```bash
   npm start
   ```

## Environment Variables

| Variabel | Keterangan | Contoh / Default |
| :--- | :--- | :--- |
| `PORT` | Port server Express | `3000` |
| `WEATHER_API_KEY` | API Key akun Visual Crossing Weather | *(isi dengan key Anda)* |
| `REDIS_URL` | URL koneksi Redis lokal (`redis://`) atau cloud TLS (`rediss://`) | `redis://localhost:6379` |
| `CACHE_TTL` | Masa berlaku cache di Redis dalam detik | `43200` (12 jam) |

## Dokumentasi Endpoint API

### 1. Health Check (Root)
- **URL:** `GET /`
- **Response `200 OK`:**
  ```json
  {
    "message": "Weather API is running"
  }
  ```

### 2. Deep Health Check
- **URL:** `GET /health`
- **Response `200 OK` (Redis terhubung):**
  ```json
  {
    "status": "OK",
    "timestamp": "2026-12-10T02:00:00.000Z",
    "uptime": 45,
    "dependencies": {
      "redis": "connected"
    }
  }
  ```
- **Response `503 Service Unavailable` (Redis terputus):**
  ```json
  {
    "status": "ERROR",
    "timestamp": "2026-12-10T02:00:00.000Z",
    "uptime": 45,
    "dependencies": {
      "redis": "disconnected"
    }
  }
  ```

### 3. Get Weather by City
- **URL:** `GET /weather/:city`
- **Example:** `GET /weather/Jakarta`
- **Headers Response:** `X-Cache: HIT` atau `X-Cache: MISS`
- **Response `200 OK`:**
  ```json
  {
    "city": "Jakarta",
    "temperature": 30,
    "condition": "Partially cloudy",
    "humidity": 71.4,
    "windSpeed": 7.6,
    "description": "Similar temperatures continuing with a chance of rain multiple days."
  }
  ```
- **Error Response `400 Bad Request`:**
  ```json
  {
    "error": true,
    "message": "Format nama kota tidak valid. Hanya huruf, spasi, titik, dan tanda hubung yang diperbolehkan."
  }
  ```
- **Error Response `404 Not Found`:**
  ```json
  {
    "error": true,
    "message": "Kota 'KotaNgasalXYZ' tidak ditemukan"
  }
  ```
- **Error Response `429 Too Many Requests`:**
  ```json
  {
    "error": true,
    "message": "Terlalu banyak permintaan dari IP ini. Silakan coba lagi setelah 15 menit."
  }
  ```
