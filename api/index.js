const app = require('../Backend');
const connectDB = require('../Backend/config/db');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return app(req, res);
  }

  try {
    await connectDB();
    return app(req, res);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'Database unavailable' }));
  }
};
