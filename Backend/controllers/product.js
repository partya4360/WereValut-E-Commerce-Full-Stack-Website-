const Product = require('../models/product');
const cloudinary = require("../config/cloudinary");
const XLSX = require('@e965/xlsx');
const path = require('path');
const fs = require('fs');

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
    ['dupattas', 'Dupatta']
]);

const normalizeHeader = (value) => String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, '')
    .replace(/[\s_-]+/g, '');

const importProductsFromSpreadsheet = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'Please upload an Excel or CSV file.' });
    }

    let importStage = 'reading';
    try {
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
        const columns = {
            name: ['name', 'productname'],
            description: ['description', 'productdescription'],
            price: ['price'],
            category: ['category'],
            stock: ['stock', 'stockquantity', 'quantity'],
            imageUrl: ['mainimage', 'mainimageurl', 'imageurl', 'image']
        };
        const columnIndexes = {};
        const missingColumns = [];
        const columnLabels = {
            name: 'Name',
            description: 'Description',
            price: 'Price',
            category: 'Category',
            stock: 'Stock',
            imageUrl: 'Main Image'
        };

        Object.entries(columns).forEach(([field, aliases]) => {
            const header = aliases.find((alias) => headerIndexes.has(alias));
            if (header) {
                columnIndexes[field] = headerIndexes.get(header);
            } else {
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
            const getValue = (field) => row[columnIndexes[field]] ?? '';
            const name = String(getValue('name')).trim();
            const description = String(getValue('description')).trim();
            const categoryKey = normalizeHeader(getValue('category'));
            const category = categoryNames.get(categoryKey);
            const price = Number(String(getValue('price')).replace(/,/g, '').trim());
            const stock = Number(String(getValue('stock')).replace(/,/g, '').trim());
            const rawImageUrl = String(getValue('imageUrl')).trim();
            const rowErrors = [];
            let imageUrl = '';

            if (!name) rowErrors.push('Name is required');
            if (!description) rowErrors.push('Description is required');
            if (!Number.isFinite(price) || price <= 0) rowErrors.push('Price must be a positive number');
            if (!category) rowErrors.push('Category must match one of the available categories');
            if (!Number.isInteger(stock) || stock < 0) rowErrors.push('Stock must be a non-negative whole number');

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
                products.push({ name, description, price, category, stock, imageUrl });
            }
        });

        if (errors.length) {
            return res.status(400).json({
                message: 'No products were imported. Fix the following rows and try again.',
                errors
            });
        }

        importStage = 'saving';
        const savedProducts = await Product.insertMany(products);
        res.status(201).json({
            message: 'Products imported successfully.',
            importedCount: savedProducts.length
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
        const products = await Product.find({});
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
            imageUrl: mainImageResult.secure_url,
            galleryImages: galleryResults.map(result => ({
                url: result.secure_url,
                publicId: result.public_id
            }))
        });
        const savedProduct = await product.save();
        res.status(201).json(savedProduct);
    }catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Error creating product.', error: error.message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body;
        const product = await Product.findById(req.params.id);

        if (product) {
            product.name = name ?? product.name;
            product.description = description ?? product.description;
            product.price = price ?? product.price;
            product.category = category ?? product.category;
            product.stock = stock ?? product.stock;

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
            res.json({message: 'Product Deleted..'});
        }else {
        res.status(404).json({message: 'Product Not Found'});
       }
    }catch (error) {
        res.status(500).json({ message: 'Server Error',error: error.message });
    }
};

module.exports = {getProductById, getProducts, updateProduct, deleteProduct, deleteGalleryImage, createProduct, importProductsFromSpreadsheet};