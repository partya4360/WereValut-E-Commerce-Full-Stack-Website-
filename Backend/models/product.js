const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true},
    description: { type: String, required: true},
    price: { type: Number, required: true},
    category: { type: String, required: true},
    stock: { type: Number, required: true},
    imageUrl: { type: String, required: true},
    galleryImages: [{
        url: { type: String, required: true },
        publicId: { type: String, required: true }
    }],
    createdAt: { type: Date, default: Date.now},
    isFeatured: { type: Boolean, default: false },
    rating: { type: Number, default:0},
    numReviews: { type: Number, default:0}
});

const Product = mongoose.model('Product', productSchema);
module.exports = Product;