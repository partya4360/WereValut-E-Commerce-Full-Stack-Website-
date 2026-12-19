const express = require('express');
const path = require('path');
const os = require('os');

const {protect} = require('../middlewere/auth');
const { admin} = require('../middlewere/admin');
const {getProductById, getProducts, createProduct, updateProduct, deleteProduct, deleteGalleryImage, importProductsFromSpreadsheet, setFeaturedProduct} = require('../controllers/product');
const multer = require('multer');
const upload = multer({ dest: os.tmpdir() });
const spreadsheetUpload = multer({
	dest: os.tmpdir(),
	limits: { fileSize: 5 * 1024 * 1024 },
	fileFilter: (req, file, callback) => {
		const extension = path.extname(file.originalname).toLowerCase();
		if (!['.xlsx', '.csv'].includes(extension)) {
			callback(new Error('Only .xlsx and .csv files are supported.'));
			return;
		}
		callback(null, true);
	}
});
const router = express.Router();
const productImages = upload.fields([
	{ name: 'image', maxCount: 1 },
	{ name: 'galleryImages', maxCount: 10 }
]);
const handleSpreadsheetUpload = (req, res, next) => {
	spreadsheetUpload.single('file')(req, res, (error) => {
		if (error) {
			const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
			return res.status(status).json({ message: error.message });
		}
		next();
	});
};

router.route('/').get(getProducts).post(protect, admin, productImages, createProduct);
router.post('/bulk', protect, admin, handleSpreadsheetUpload, importProductsFromSpreadsheet);
router.patch('/:id/featured', protect, admin, express.json(), setFeaturedProduct);
router.route('/:id/gallery/:imageId').delete(protect, admin, deleteGalleryImage);
router.route('/:id').get(getProductById).put(protect, admin, productImages, updateProduct).delete(protect, admin, deleteProduct);
 module.exports = router;