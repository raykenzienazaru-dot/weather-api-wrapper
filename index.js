// File: index.js
const app = require('./src/app');
const config = require('./src/config/config');

app.listen(config.PORT, () => {
  console.log(`[SERVER] Server berjalan di http://localhost:${config.PORT}`);
});
