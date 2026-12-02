const app = require('./app');
const config = require('./config');
const connectDB = require('./config/db');

async function start() {
  try {
    await connectDB();
    app.listen(config.port, () => {
      console.log(`API running on http://localhost:${config.port}/api/v1`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
