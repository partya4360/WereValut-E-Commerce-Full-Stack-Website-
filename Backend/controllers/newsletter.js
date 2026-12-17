const NewsletterSubscriber = require('../models/newsletterSubscriber');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribeNewsletter = async (req, res) => {
  const rawEmail = req.body?.email;
  if (typeof rawEmail !== 'string') {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }

  const email = rawEmail.trim().toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }

  try {
    await NewsletterSubscriber.create({ email });
    return res.status(201).json({ message: 'You are subscribed to WereValut updates.' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email is already subscribed.' });
    }

    console.error('Newsletter subscription failed:', error);
    return res.status(500).json({ message: 'Could not save your subscription. Please try again later.' });
  }
};

module.exports = { subscribeNewsletter };
