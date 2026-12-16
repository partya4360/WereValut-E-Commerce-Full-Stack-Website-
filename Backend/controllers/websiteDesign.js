const cloudinary = require('../config/cloudinary');
const WebsiteDesign = require('../models/websiteDesign');

const websiteDesignCache = {
  value: null,
  expiresAt: 0
};

const toHeroImage = (image) => ({
  url: image?.url || '',
  publicId: image?.publicId || '',
  mobileUrl: image?.mobileUrl || '',
  mobilePublicId: image?.mobilePublicId || '',
  title: image?.title || ''
});

const toMostLovedProduct = (product) => ({
  name: product?.name || '',
  imageUrl: product?.imageUrl || '',
  imagePublicId: product?.imagePublicId || '',
  description: product?.description || '',
  rating: product?.rating || 0,
  mrp: product?.mrp || 0
});

const parseRemoveIndexes = (value) => new Set(
  String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
    .map(Number)
    .filter((index) => Number.isInteger(index) && index >= 0 && index < 3)
);

const getWebsiteDesign = async (req, res) => {
  try {
    res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    if (websiteDesignCache.expiresAt > Date.now()) {
      return res.json(websiteDesignCache.value);
    }
    const design = await WebsiteDesign.findOne({}).lean();
    const value = {
      heroImages: (design?.heroImages?.length ? design.heroImages : design?.heroVideos)?.map((image) => ({
        url: image.url,
        publicId: image.publicId,
        mobileUrl: image.mobileUrl || '',
        mobilePublicId: image.mobilePublicId || '',
        title: image.title || ''
      })) || [],
      mostLovedProducts: design?.mostLovedProducts?.map(toMostLovedProduct) || []
    };
    websiteDesignCache.value = value;
    websiteDesignCache.expiresAt = Date.now() + 60 * 1000;
    res.json(value);
  } catch (error) {
    res.status(500).json({ message: 'Could not load website design.', error: error.message });
  }
};

const updateWebsiteDesign = async (req, res) => {
  try {
    let design = await WebsiteDesign.findOne({});
    if (!design) design = new WebsiteDesign();

    const images = (design.heroImages?.length ? design.heroImages : design.heroVideos || [])
      .slice(0, 3)
      .map(toHeroImage);
    while (images.length < 3) images.push({ url: '', publicId: '' });
    const mostLovedProducts = (design.mostLovedProducts || [])
      .slice(0, 3)
      .map(toMostLovedProduct);
    while (mostLovedProducts.length < 3) {
      mostLovedProducts.push(toMostLovedProduct());
    }

    const removeIndexes = parseRemoveIndexes(req.body.removeHeroImages);
    const removeMobileIndexes = parseRemoveIndexes(req.body.removeHeroMobileImages);
    const removeMostLovedIndexes = parseRemoveIndexes(req.body.removeMostLovedImages);

    for (let index = 0; index < 3; index += 1) {
      const file = req.files?.[`heroImage${index}`]?.[0];
      const mobileFile = req.files?.[`heroMobileImage${index}`]?.[0];

      if (file) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: 'werevalut/hero-images'
        });

        if (images[index]?.publicId) {
          await cloudinary.uploader.destroy(images[index].publicId);
        }
        images[index] = {
          ...images[index],
          url: result.secure_url,
          publicId: result.public_id
        };
      } else if (removeIndexes.has(index) && images[index]?.publicId) {
        await cloudinary.uploader.destroy(images[index].publicId);
        images[index] = { ...images[index], url: '', publicId: '' };
      }

      if (mobileFile) {
        const result = await cloudinary.uploader.upload(mobileFile.path, {
          folder: 'werevalut/hero-mobile-images'
        });
        if (images[index]?.mobilePublicId) {
          await cloudinary.uploader.destroy(images[index].mobilePublicId);
        }
        images[index] = {
          ...images[index],
          mobileUrl: result.secure_url,
          mobilePublicId: result.public_id
        };
      } else if (removeMobileIndexes.has(index) && images[index]?.mobilePublicId) {
        await cloudinary.uploader.destroy(images[index].mobilePublicId);
        images[index] = { ...images[index], mobileUrl: '', mobilePublicId: '' };
      }

      const title = String(req.body[`heroTitle${index}`] ?? '').trim();
      if (Object.prototype.hasOwnProperty.call(req.body, `heroTitle${index}`)) {
        images[index] = { ...images[index], title: title.slice(0, 100) };
      }

      const mostLovedImage = req.files?.[`mostLovedImage${index}`]?.[0];
      if (mostLovedImage) {
        const result = await cloudinary.uploader.upload(mostLovedImage.path, {
          folder: 'werevalut/most-loved-products'
        });
        if (mostLovedProducts[index].imagePublicId) {
          await cloudinary.uploader.destroy(mostLovedProducts[index].imagePublicId);
        }
        mostLovedProducts[index] = {
          ...mostLovedProducts[index],
          imageUrl: result.secure_url,
          imagePublicId: result.public_id
        };
      } else if (removeMostLovedIndexes.has(index) && mostLovedProducts[index].imagePublicId) {
        await cloudinary.uploader.destroy(mostLovedProducts[index].imagePublicId);
        mostLovedProducts[index] = {
          ...mostLovedProducts[index],
          imageUrl: '',
          imagePublicId: ''
        };
      }

      if (Object.prototype.hasOwnProperty.call(req.body, `mostLovedDescription${index}`)) {
        mostLovedProducts[index].description = String(req.body[`mostLovedDescription${index}`] || '').trim().slice(0, 500);
      }
      if (Object.prototype.hasOwnProperty.call(req.body, `mostLovedName${index}`)) {
        mostLovedProducts[index].name = String(req.body[`mostLovedName${index}`] || '').trim().slice(0, 100);
      }
      if (Object.prototype.hasOwnProperty.call(req.body, `mostLovedRating${index}`)) {
        mostLovedProducts[index].rating = Number(req.body[`mostLovedRating${index}`]);
      }
      if (Object.prototype.hasOwnProperty.call(req.body, `mostLovedMrp${index}`)) {
        mostLovedProducts[index].mrp = Number(req.body[`mostLovedMrp${index}`]);
      }
    }

    design.heroImages = images;
    design.mostLovedProducts = mostLovedProducts;
    design.heroVideos = undefined;
    await design.save();

    res.json({
      heroImages: images.map((image) => ({
        url: image.url,
        publicId: image.publicId,
        mobileUrl: image.mobileUrl || '',
        mobilePublicId: image.mobilePublicId || '',
        title: image.title || ''
      })),
      mostLovedProducts: mostLovedProducts.map(toMostLovedProduct)
    });
  } catch (error) {
    console.error('Website design update failed:', error);
    res.status(500).json({ message: error.message || 'Could not update website design.', error: error.message });
  }
};

module.exports = { getWebsiteDesign, updateWebsiteDesign };
