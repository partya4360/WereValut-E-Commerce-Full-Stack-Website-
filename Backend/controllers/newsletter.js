const NewsletterSubscriber = require('../models/newsletterSubscriber');
const sendEmail = require('../utils/sendEmail');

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
    try {
      await sendEmail({
        email,
        subject: 'Welcome to the WearValut Newsletter',
        message: `
          <div style="font-family:Arial,sans-serif;color:#1f2937">
            <h2>Welcome to WearValut!</h2>
            <p>You are now subscribed to receive our latest collections, exclusive offers, and styling updates.</p>
            <p>Thank you for joining us.</p>
            <p><strong>Team WearValut</strong></p>
          </div>
        `
      });
    } catch (emailError) {
      console.error(`Failed to send newsletter confirmation to ${email}:`, emailError.message);
    }
    return res.status(201).json({ message: 'You are subscribed to WearValut updates.' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email is already subscribed.' });
    }

    console.error('Newsletter subscription failed:', error);
    return res.status(500).json({ message: 'Could not save your subscription. Please try again later.' });
  }
};

module.exports = { subscribeNewsletter };
