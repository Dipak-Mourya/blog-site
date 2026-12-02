const dns = require('dns');
const mongoose = require('mongoose');
const config = require('./index');

async function connectDB() {
  if (!config.mongoUri) {
    throw new Error('MONGO_URI is not set. Check server/.env');
  }

  // Some Windows/ISP setups can't answer the SRV lookup that mongodb+srv:// needs.
  // DNS_SERVERS=8.8.8.8,1.1.1.1 makes Node use public resolvers instead.
  if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
  }

  await mongoose.connect(config.mongoUri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = connectDB;
