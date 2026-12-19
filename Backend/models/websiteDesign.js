const mongoose = require('mongoose');

const heroImageSchema = new mongoose.Schema({
  url: { type: String, default: '' },
  publicId: { type: String, default: '' },
  mobileUrl: { type: String, default: '' },
  mobilePublicId: { type: String, default: '' },
  title: { type: String, default: '', maxlength: 100 }
}, { _id: false });

const mostLovedProductSchema = new mongoose.Schema({
  name: { type: String, default: '', maxlength: 100 },
  imageUrl: { type: String, default: '' },
  imagePublicId: { type: String, default: '' },
  description: { type: String, default: '', maxlength: 500 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  mrp: { type: Number, default: 0, min: 0 }
}, { _id: false });

const featuredProductSchema = new mongoose.Schema({
  name: { type: String, default: '', maxlength: 100 },
  imageUrl: { type: String, default: '' },
  imagePublicId: { type: String, default: '' }
}, { _id: false });

const websiteDesignSchema = new mongoose.Schema({
  heroImages: {
    type: [heroImageSchema],
    default: [ {}, {}, {} ],
    validate: {
      validator: (images) => images.length <= 3,
      message: 'A maximum of 3 hero images is allowed.'
    }
  },
  mostLovedProducts: {
    type: [mostLovedProductSchema],
    default: [],
    validate: {
      validator: (products) => products.length <= 3,
      message: 'A maximum of 3 most loved products is allowed.'
    }
  },
  featuredProducts: {
    type: [featuredProductSchema],
    default: [],
    validate: {
      validator: (products) => products.length <= 4,
      message: 'A maximum of 4 featured products is allowed.'
    }
  },
  heroVideos: { type: [heroImageSchema] }
}, { timestamps: true });

module.exports = mongoose.model('WebsiteDesign', websiteDesignSchema);
