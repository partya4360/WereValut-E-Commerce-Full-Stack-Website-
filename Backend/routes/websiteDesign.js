const express = require('express');
const multer = require('multer');
const os = require('os');
const { protect } = require('../middlewere/auth');
const { admin } = require('../middlewere/admin');
const { getWebsiteDesign, updateWebsiteDesign } = require('../controllers/websiteDesign');

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

const heroImageUploads = upload.fields([
  { name: 'heroImage0', maxCount: 1 },
  { name: 'heroImage1', maxCount: 1 },
  { name: 'heroImage2', maxCount: 1 },
  { name: 'heroMobileImage0', maxCount: 1 },
  { name: 'heroMobileImage1', maxCount: 1 },
  { name: 'heroMobileImage2', maxCount: 1 },
  { name: 'mostLovedImage0', maxCount: 1 },
  { name: 'mostLovedImage1', maxCount: 1 },
  { name: 'mostLovedImage2', maxCount: 1 },
  { name: 'featuredImage0', maxCount: 1 },
  { name: 'featuredImage1', maxCount: 1 },
  { name: 'featuredImage2', maxCount: 1 },
  { name: 'featuredImage3', maxCount: 1 }
]);

const router = express.Router();

router.get('/', getWebsiteDesign);
router.put('/', protect, admin, heroImageUploads, updateWebsiteDesign);

module.exports = router;
