const express = require('express');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const userRoutes = require('./routes/auth');
const products = require('./routes/product');
const orders = require('./routes/orders');
const payments = require('./routes/payment');
const analytics = require('./routes/analyatics');
const websiteDesignRoutes = require('./routes/websiteDesign');
const newsletterRoutes = require('./routes/newsletter');

dotenv.config({ path: path.resolve(__dirname, '.env') });
const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const frontendOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: frontendOrigins.length ? frontendOrigins : '*'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'database unavailable'
  });
});

app.use('/api/auth', userRoutes);
app.use('/api/products', products);
app.use('/api/orders', orders);
app.use('/api/payments', payments);
app.use('/api/analytics', analytics);
app.use('/api/analyatics', analytics);
app.use('/api/website-design', websiteDesignRoutes);
app.use('/api/newsletter', newsletterRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

if (isProduction) {
  const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
  const frontendIndexPath = path.join(frontendDistPath, 'index.html');

  if (fs.existsSync(frontendIndexPath)) {
    app.use(express.static(frontendDistPath));
    app.get('/{*path}', (req, res, next) => {
      res.sendFile(frontendIndexPath, (error) => {
        if (error) next(error);
      });
    });
  } else {
    app.get('/', (req, res) => {
      res.send('WereValut Backend is working...');
    });
  }
} else {
  app.get('/', (req, res) => {
    res.send('WereValut Backend is working...');
  });
}

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`server is running on ${PORT}`);
      });
    })
    .catch((error) => {
      console.error('MongoDB connection failed:', error.message);
      process.exitCode = 1;
    });
}

module.exports = app;
