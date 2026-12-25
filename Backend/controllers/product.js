const Product = require('../models/product');
const cloudinary = require("../config/cloudinary");
const XLSX = require('@e965/xlsx');
const path = require('path');
const fs = require('fs');

const featuredProductsCache = {
    value: null,
    expiresAt: 0
};

const invalidateFeaturedProductsCache = () => {
    featuredProductsCache.value = null;
    featuredProductsCache.expiresAt = 0;
};

const categoryNames = new Map([
    ['shirt', 'Shirts'],
    ['shirts', 'Shirts'],
    ['pants', 'Pants'],
    ['tshirt', 'T-Shirts'],
    ['tshirts', 'T-Shirts'],
    ['ethnicwear', 'Ethnic Wear'],
    ['saree', 'Sarees'],
    ['sarees', 'Sarees'],
    ['onepiece', 'One Piece'],
    ['kurti', 'Kurtis'],
    ['kurtis', 'Kurtis'],
    ['dupatta', 'Dupatta'],
    ['dupattas', 'Dupatta'],
    ['jewellery', 'Jewellery'],
    ['jewelery', 'Jewellery'],
    ['blouse', 'Blouses'],
    ['blouses', 'Blouses']
]);

const normalizeHeader = (value) => String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, '')
    .replace(/[^a-z0-9]/g, '');

const normalizeProductName = (value) => String(value ?? '').trim().toLowerCase();

const importProductsFromSpreadsheet = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'Please upload an Excel or CSV file.' });
    }

    let importStage = 'reading';
    try {
        const selectedCategory = String(req.body.category || '').trim();
        const selectedCategoryKey = normalizeHeader(selectedCategory);
        const selectedCategoryName = categoryNames.get(selectedCategoryKey);
        if (selectedCategory && !selectedCategoryName) {
            return res.status(400).json({ message: 'Invalid product category.' });
        }

        const workbook = XLSX.readFile(req.file.path, { cellFormula: false });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
            return res.status(400).json({ message: 'The spreadsheet has no worksheets.' });
        }

        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
            header: 1,
            raw: true,
            defval: '',
            blankrows: true
        });
        const headers = rows[0] || [];
        const headerIndexes = new Map(
            headers.map((header, index) => [normalizeHeader(header), index])
        );
        const galleryImageAliases = new Set([
            'images',
            'photos',
            'subimages',
            'subimage',
            'subimageurls',
            'subimagesurls',
            'subimageurl',
            'subphoto',
            'subphotourl',
            'subphoto1',
            'subphoto1url',
            'subphoto2',
            'subphoto2url',
            'subphoto3',
            'subphoto3url',
            'additionalphoto',
            'additionalphotourl',
            'additionalphotos',
            'galleryimage',
            'galleryimages',
            'galleryimageurls'
        ]);
        const galleryImageIndexes = headers
            .map((header, index) => ({ header: normalizeHeader(header), index }))
            .filter(({ header }) => galleryImageAliases.has(header))
            .map(({ index }) => index);
        const columns = {
            name: ['name', 'productname', 'sareename'],
            description: ['description', 'productdescription', '2linedescription'],
            price: ['price', 'marketpriceinr'],
            stock: ['stock', 'stockquantity', 'quantity'],
            imageUrl: ['mainimage', 'mainimageurl', 'mainphotourl', 'imageurl', 'image'],
            galleryImages: [
                'images',
                'photos',
                'subimages',
                'subimage',
                'subimageurls',
                'subimagesurls',
                'subimageurl',
                'subphoto',
                'subphotourl',
                'subphoto1',
                'subphoto1url',
                'subphoto2',
                'subphoto2url',
                'subphoto3',
                'subphoto3url',
                'additionalphoto',
                'additionalphotourl',
                'additionalphotos',
                'galleryimage',
                'galleryimages',
                'galleryimageurls'
            ],
            rating: ['rating', 'customerrating', 'customerratingoutof5']
        };
        if (!selectedCategory) {
            columns.category = ['category'];
        }
        const columnIndexes = {};
        const missingColumns = [];
        const columnLabels = {
            name: 'Name',
            description: 'Description',
            price: 'Price',
            category: 'Category',
            stock: 'Stock',
            imageUrl: 'Main Image',
            galleryImages: 'Sub Photos',
            rating: 'Rating'
        };

        Object.entries(columns).forEach(([field, aliases]) => {
            const header = aliases.find((alias) => headerIndexes.has(alias));
            if (header) {
                columnIndexes[field] = headerIndexes.get(header);
            } else if (field !== 'stock' && field !== 'rating' && field !== 'galleryImages') {
                missingColumns.push(columnLabels[field]);
            }
        });

        if (missingColumns.length) {
            return res.status(400).json({
                message: `Missing required columns: ${missingColumns.join(', ')}.`
            });
        }

        const productRows = rows.slice(1)
            .map((row, index) => ({ row, rowNumber: index + 2 }))
            .filter(({ row }) => row.some((value) => String(value ?? '').trim() !== ''));

        if (productRows.length === 0) {
            return res.status(400).json({ message: 'The spreadsheet contains no product rows.' });
        }
        if (productRows.length > 100) {
            return res.status(400).json({ message: 'A maximum of 100 products can be imported at once.' });
        }

        const products = [];
        const errors = [];

        productRows.forEach(({ row, rowNumber }) => {
            const getValue = (field) => columnIndexes[field] === undefined ? '' : row[columnIndexes[field]] ?? '';
            const name = String(getValue('name')).trim();
            const description = String(getValue('description')).trim();
            const categoryKey = selectedCategoryName
                ? selectedCategoryKey
                : normalizeHeader(getValue('category'));
            const category = selectedCategoryName || categoryNames.get(categoryKey);
            const price = Number(String(getValue('price')).replace(/,/g, '').trim());
            const rawStock = String(getValue('stock')).replace(/,/g, '').trim();
            const stock = rawStock === '' ? undefined : Number(rawStock);
            const rawRating = String(getValue('rating')).trim();
            const rating = rawRating === '' ? undefined : Number(rawRating);
            const rawImageUrl = String(getValue('imageUrl')).trim();
            const rowErrors = [];
            let imageUrl = '';
            const galleryImages = [];

            galleryImageIndexes.forEach((galleryIndex) => {
                const rawGalleryValue = String(row[galleryIndex] ?? '').trim();
                if (!rawGalleryValue) return;

                const galleryValues = rawGalleryValue.match(/https:\/\/[^\s,\n|;]+/gi) || [];
                const valuesToValidate = galleryValues.length > 0
                    ? galleryValues
                    : rawGalleryValue.split(/[\n|;,]+/).map((value) => value.trim()).filter(Boolean);

                valuesToValidate.forEach((value) => {
                    try {
                        const parsedGalleryUrl = new URL(value);
                        if (parsedGalleryUrl.protocol !== 'https:' || !parsedGalleryUrl.hostname || parsedGalleryUrl.username || parsedGalleryUrl.password) {
                            rowErrors.push('Sub Photo URLs must be valid HTTPS URLs');
                        } else {
                            galleryImages.push({
                                url: parsedGalleryUrl.href,
                                publicId: `imported-sub-photo-${galleryImages.length + 1}`
                            });
                        }
                    } catch {
                        rowErrors.push('Sub Photo URLs must be valid HTTPS URLs');
                    }
                });
            });

            if (!name) rowErrors.push('Name is required');
            if (!description) rowErrors.push('Description is required');
            if (!Number.isFinite(price) || price <= 0) rowErrors.push('Price must be a positive number');
            if (!category) rowErrors.push('Category must match one of the available categories');
            if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
                rowErrors.push('Stock must be a non-negative whole number');
            }
            if (rating !== undefined && (!Number.isFinite(rating) || rating < 0 || rating > 5)) {
                rowErrors.push('Rating must be a number from 0 to 5');
            }

            try {
                const parsedImageUrl = new URL(rawImageUrl);
                if (parsedImageUrl.protocol !== 'https:' || !parsedImageUrl.hostname || parsedImageUrl.username || parsedImageUrl.password) {
                    rowErrors.push('Main Image must be a valid HTTPS URL');
                } else {
                    imageUrl = parsedImageUrl.href;
                }
            } catch {
                rowErrors.push('Main Image must be a valid HTTPS URL');
            }

            if (rowErrors.length) {
                errors.push(`Row ${rowNumber}: ${rowErrors.join('; ')}`);
            } else {
                products.push({
                    name,
                    description,
                    price,
                    category,
                    ...(stock === undefined ? {} : { stock }),
                    ...(rating === undefined ? {} : { rating }),
                    imageUrl,
                    galleryImages
                });
            }
        });

        if (errors.length) {
            return res.status(400).json({
                message: 'No products were imported. Fix the following rows and try again.',
                errors
            });
        }

        importStage = 'saving';
        const existingProducts = await Product.find({
            $or: products.flatMap((product) => [
                { name: product.name, category: product.category },
                { imageUrl: product.imageUrl }
            ])
        }).select('_id name category imageUrl');
        const usedProductIds = new Set();
        const operations = [];

        for (const [index, product] of products.entries()) {
            const rowNumber = productRows[index].rowNumber;
            const matchingByName = existingProducts.filter((existingProduct) =>
                normalizeProductName(existingProduct.name) === normalizeProductName(product.name)
                && normalizeHeader(existingProduct.category) === normalizeHeader(product.category)
            );
            const matchingByImage = existingProducts.filter((existingProduct) =>
                existingProduct.imageUrl === product.imageUrl
            );
            let existingProduct;

            if (matchingByName.length > 1) {
                errors.push(`Row ${rowNumber}: More than one existing product has this name and category.`);
                continue;
            } else if (matchingByName.length === 1) {
                existingProduct = matchingByName[0];
            } else if (matchingByImage.length > 1) {
                errors.push(`Row ${rowNumber}: This image URL belongs to more than one existing product; keep the product name unchanged or use a unique image URL.`);
                continue;
            } else if (matchingByImage.length === 1) {
                existingProduct = matchingByImage[0];
            }

            if (existingProduct && usedProductIds.has(String(existingProduct._id))) {
                errors.push(`Row ${rowNumber}: Multiple spreadsheet rows match the same existing product.`);
                continue;
            }
            if (existingProduct) {
                usedProductIds.add(String(existingProduct._id));
            }

            const fieldsToSet = {
                name: product.name,
                description: product.description,
                price: product.price,
                category: product.category,
                imageUrl: product.imageUrl,
                galleryImages: product.galleryImages
            };
            const fieldsOnInsert = {};
            if (product.stock === undefined) {
                fieldsOnInsert.stock = 0;
            } else {
                fieldsToSet.stock = product.stock;
            }
            if (product.rating !== undefined) {
                fieldsToSet.rating = product.rating;
            }

            operations.push({
                updateOne: {
                    filter: existingProduct
                        ? { _id: existingProduct._id }
                        : { name: product.name, category: product.category },
                    update: { $set: fieldsToSet, $setOnInsert: fieldsOnInsert },
                    upsert: !existingProduct
                }
            });
        }

        if (errors.length) {
            return res.status(400).json({
                message: 'No products were imported. Fix the following rows and try again.',
                errors
            });
        }

        const result = await Product.bulkWrite(operations);
        invalidateFeaturedProductsCache();
        res.status(201).json({
            message: 'Products imported successfully.',
            importedCount: result.upsertedCount + result.matchedCount,
            createdCount: result.upsertedCount,
            updatedCount: result.matchedCount
        });
    } catch (error) {
        console.error('Failed to import products from spreadsheet:', error);
        if (importStage === 'saving') {
            res.status(500).json({ message: 'Could not save imported products. Please try again.' });
        } else {
            res.status(400).json({ message: 'Could not read the spreadsheet. Upload a valid .xlsx or .csv file.' });
        }
    } finally {
        try {
            await fs.promises.unlink(req.file.path);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                console.error('Failed to remove uploaded spreadsheet:', error);
            }
        }
    }
};

const getProducts = async (req, res) => {
    try {
        const isFeaturedRequest = (
            req.query.limit &&
            !req.query.name &&
            !req.query.category
        );
        if (isFeaturedRequest) {
            res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        } else {
            res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
        }
        const filter = {};
        const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
        const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
        if (isFeaturedRequest) {
            filter.isFeatured = true;
        }
        if (name) {
            const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.name = new RegExp(escapedName, 'i');
        }
        if (category) {
            const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.category = new RegExp(escapedCategory, 'i');
        }

        const limit = Number.parseInt(req.query.limit, 10);
        if (isFeaturedRequest && featuredProductsCache.expiresAt > Date.now()) {
            return res.json(featuredProductsCache.value);
        }

        const productsQuery = Product.find(filter)
            .select('name price category imageUrl galleryImages rating numReviews stock isFeatured createdAt')
            .sort({ createdAt: -1 })
            .lean();
        if (Number.isInteger(limit) && limit > 0) {
            productsQuery.limit(Math.min(limit, 100));
        }
        const products = await productsQuery;
        if (isFeaturedRequest) {
            featuredProductsCache.value = products;
            featuredProductsCache.expiresAt = Date.now() + 60 * 1000;
        }
        res.json(products);
    } catch (error) {
        console.error('Failed to fetch products:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (product) {
            res.json(product);
        } else {
            res.status(404).json({ message: 'Product nor Found' });
        }

    } catch (error) {
        console.error('Failed to fetch product:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const createProduct = async (req, res) =>{
    try{
        const {name, description, price, category, stock} = req.body;
        const isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
        if (isFeatured) {
            const featuredCount = await Product.countDocuments({ isFeatured: true });
            if (featuredCount >= 4) {
                return res.status(400).json({ message: 'A maximum of 4 Featured Products can be selected.' });
            }
        }
        const mainImage = req.files?.image?.[0];
        if (!mainImage) {
            return res.status(400).json({ message: 'Main product image is required.' });
        }

        const mainImageResult = await cloudinary.uploader.upload(mainImage.path);
        const galleryResults = await Promise.all(
            (req.files?.galleryImages || []).map(file => cloudinary.uploader.upload(file.path))
        );
        const product = new Product({
            name,
            description,
            price,
            category,
            stock,
            isFeatured,
            imageUrl: mainImageResult.secure_url,
            galleryImages: galleryResults.map(result => ({
                url: result.secure_url,
                publicId: result.public_id
            }))
        });
        const savedProduct = await product.save();
        invalidateFeaturedProductsCache();
        res.status(201).json(savedProduct);
    }catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Error creating product.', error: error.message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body;
        const isFeatured = req.body.isFeatured === undefined
            ? undefined
            : req.body.isFeatured === 'true' || req.body.isFeatured === true;
        const product = await Product.findById(req.params.id);

        if (product) {
            if (isFeatured === true && !product.isFeatured) {
                const featuredCount = await Product.countDocuments({ isFeatured: true });
                if (featuredCount >= 4) {
                    return res.status(400).json({ message: 'A maximum of 4 Featured Products can be selected.' });
                }
            }
            product.name = name ?? product.name;
            product.description = description ?? product.description;
            product.price = price ?? product.price;
            product.category = category ?? product.category;
            product.stock = stock ?? product.stock;
            if (isFeatured !== undefined) product.isFeatured = isFeatured;

            const mainImage = req.files?.image?.[0];
            if (mainImage) {
                const result = await cloudinary.uploader.upload(mainImage.path);
                product.imageUrl = result.secure_url;
            }

            const galleryResults = await Promise.all(
                (req.files?.galleryImages || []).map(file => cloudinary.uploader.upload(file.path))
            );
            product.galleryImages.push(...galleryResults.map(result => ({
                url: result.secure_url,
                publicId: result.public_id
            })));

            const updatedProduct = await product.save();
            invalidateFeaturedProductsCache();
            res.json(updatedProduct);
        } else {
            res.status(404).json({ message: 'Product Not Found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error',error:error.message });
    }
};

const deleteGalleryImage = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product Not Found' });
        }

        const image = product.galleryImages.id(req.params.imageId);
        if (!image) {
            return res.status(404).json({ message: 'Gallery image not found' });
        }

        await cloudinary.uploader.destroy(image.publicId);
        product.galleryImages.pull({ _id: image._id });
        await product.save();
        res.json({ message: 'Gallery image deleted.', galleryImages: product.galleryImages });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting gallery image.', error: error.message });
    }
};

const deleteProduct = async (req, res) =>{
    try{
        const product = await Product.findById(req.params.id);
        if(product){
            await product.deleteOne();
            invalidateFeaturedProductsCache();
            res.json({message: 'Product Deleted..'});
        }else {
        res.status(404).json({message: 'Product Not Found'});
       }
    }catch (error) {
        res.status(500).json({ message: 'Server Error',error: error.message });
    }
};

const setFeaturedProduct = async (req, res) => {
   try {
       const product = await Product.findById(req.params.id);
       if (!product) {
           return res.status(404).json({ message: 'Product Not Found' });
       }
       const nextIsFeatured = req.body.isFeatured === true;
       if (nextIsFeatured && !product.isFeatured) {
           const featuredCount = await Product.countDocuments({ isFeatured: true });
           if (featuredCount >= 4) {
               return res.status(400).json({ message: 'A maximum of 4 Featured Products can be selected.' });
           }
       }
       product.isFeatured = nextIsFeatured;
       await product.save();
       invalidateFeaturedProductsCache();
       res.json(product);
   } catch (error) {
       res.status(500).json({ message: 'Could not update featured status.', error: error.message });
   }
};

module.exports = {getProductById, getProducts, updateProduct, deleteProduct, deleteGalleryImage, createProduct, importProductsFromSpreadsheet, setFeaturedProduct};