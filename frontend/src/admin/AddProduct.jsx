import { useRef, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../styles/admin-product.css';
import { API_BASE_URL } from '../config';

const productCategories = [
  'Shirts',
  'Pants',
  'T-Shirts',
  'Ethnic Wear',
  'Sarees',
  'One Piece',
  'Kurtis',
  'Dupatta',
  'Jewellery',
  'Blouses'
];

const AddProduct = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', category: '', stock: '', isFeatured: false
  });
  const [image, setImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [spreadsheetFile, setSpreadsheetFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [addMethod, setAddMethod] = useState('single');
  const spreadsheetInputRef = useRef(null);

  if (!user || user.role !== 'admin') {
    navigate('/');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category) return alert('Please select a product category');
    if (!image) return alert('Please select an image');
    
    setLoading(true);
    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('price', formData.price);
    data.append('category', formData.category);
    data.append('stock', formData.stock);
    data.append('isFeatured', String(formData.isFeatured));
    data.append('image', image);
    galleryImages.forEach((galleryImage) => data.append('galleryImages', galleryImage));

    try {
      const res = await fetch(`${API_BASE_URL}/api/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
        body: data
      });
      const responseData = await res.json();
      
      if (res.ok) {
        alert('Product created successfully with Cloudinary Image URL!');
        navigate('/shop');
      } else {
        alert(responseData.message || 'Error creating product');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSpreadsheetImport = async (event) => {
    event.preventDefault();
    if (!spreadsheetFile) {
      setImportStatus({ type: 'error', message: 'Please choose an .xlsx or .csv file.' });
      return;
    }

    setImporting(true);
    setImportStatus(null);
    const data = new FormData();
    data.append('file', spreadsheetFile);
    data.append('category', formData.category);

    try {
      const res = await fetch(`${API_BASE_URL}/api/products/bulk`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
        body: data
      });
      const responseData = await res.json();
      if (!res.ok) {
        const details = Array.isArray(responseData.errors) ? `\n${responseData.errors.join('\n')}` : '';
        throw new Error(`${responseData.message || 'Could not import products.'}${details}`);
      }

      setImportStatus({
        type: 'success',
        message: `${responseData.createdCount} products added, ${responseData.updatedCount} existing products updated.`
      });
      setSpreadsheetFile(null);
      if (spreadsheetInputRef.current) spreadsheetInputRef.current.value = '';
    } catch (error) {
      console.error('Could not import spreadsheet products:', error);
      setImportStatus({ type: 'error', message: error.message });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="admin-product-shell">
      <h2 style={{ color: '#f97316', marginBottom: '20px' }}>Add New Product</h2>
      <div className="admin-category-select" role="group" aria-label="Product category" aria-required="true">
        <span className="admin-category-label">Select Category</span>
        <div className="admin-category-options">
          {productCategories.map((category) => (
            <button
              key={category}
              type="button"
              className={`admin-category-option${formData.category === category ? ' is-selected' : ''}`}
              aria-pressed={formData.category === category}
              onClick={() => {
                setFormData((existing) => ({ ...existing, category }));
                setImportStatus(null);
                setAddMethod('single');
              }}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {formData.category && (
        <>
          <div className="admin-add-methods" role="group" aria-label="Choose product add method">
            <button
              type="button"
              className={`admin-add-method${addMethod === 'single' ? ' is-selected' : ''}`}
              aria-pressed={addMethod === 'single'}
              onClick={() => setAddMethod('single')}
            >
              <strong>Add 1 Product</strong>
              <span>Add product details manually</span>
            </button>
            <button
              type="button"
              className={`admin-add-method${addMethod === 'excel' ? ' is-selected' : ''}`}
              aria-pressed={addMethod === 'excel'}
              onClick={() => setAddMethod('excel')}
            >
              <strong>Import Excel / CSV</strong>
              <span>Add multiple products for {formData.category}</span>
            </button>
          </div>

          {addMethod === 'excel' ? (
            <section className="admin-bulk-import">
              <h3>Import {formData.category} Products</h3>
              <p>
                Upload an .xlsx or .csv file with up to 100 products.
                Required columns: Name, Description, Price, Main Photo URL.
                Optional Sub Images columns: Sub Images, Images, Sub Photo URL, Sub Photo 1, Sub Photo 2, or Sub Photo 3.
                You can also add multiple sub-photo links separated by commas or new lines.
                Stock is optional and defaults to 0. Image URLs must be publicly accessible HTTPS links.
                Re-imports update matching products by name and category, or by a unique Main Photo URL if the name changes.
              </p>
              <form onSubmit={handleSpreadsheetImport} className="admin-product-form">
                <div className="admin-photo-section">
                  <label htmlFor="product-spreadsheet">Excel or CSV file</label>
                  <input
                    ref={spreadsheetInputRef}
                    id="product-spreadsheet"
                    type="file"
                    accept=".xlsx,.csv"
                    required
                    onChange={(event) => {
                      setSpreadsheetFile(event.target.files?.[0] || null);
                      setImportStatus(null);
                    }}
                    className="admin-file-input"
                  />
                </div>
                <button type="submit" disabled={importing} className="btn">
                  {importing ? 'Importing Products...' : `Import ${formData.category} Products`}
                </button>
                {importStatus && (
                  <p
                    role="status"
                    className="admin-import-status"
                    style={{ color: importStatus.type === 'success' ? '#10b981' : '#f87171' }}
                  >
                    {importStatus.message}
                  </p>
                )}
              </form>
            </section>
          ) : (
            <form onSubmit={handleSubmit} className="admin-product-form">
              <input
                type="text" placeholder="Product Name" required
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                style={inputStyle}
              />
              <textarea
                placeholder="Description" required rows="4"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                style={inputStyle}
              />
              <input
                type="number" placeholder="Price" required
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                style={inputStyle}
              />
              <input
                type="number" placeholder="Stock Quantity" required
                value={formData.stock}
                onChange={(e) => setFormData({...formData, stock: e.target.value})}
                style={inputStyle}
              />

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fafafa' }}>
                <input
                  type="checkbox"
                  checked={formData.isFeatured}
                  onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                />
                Add this product to Featured Products
              </label>

              <div className="admin-photo-section">
                <label htmlFor="main-product-image">Main Product Photo</label>
                <input
                  id="main-product-image"
                  type="file" accept="image/*" required
                  onChange={(e) => setImage(e.target.files[0])}
                  className="admin-file-input"
                />
              </div>

              <div className="admin-photo-section">
                <label htmlFor="gallery-product-images">Additional Product Photos</label>
                <input
                  id="gallery-product-images"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setGalleryImages(Array.from(e.target.files || []))}
                  className="admin-file-input"
                />
                {galleryImages.length > 0 && (
                  <p className="admin-selected-count">{galleryImages.length} additional photos selected</p>
                )}
              </div>

              <button type="submit" disabled={loading} className="btn" style={{ marginTop: '10px' }}>
                {loading ? 'Uploading & Creating...' : `Publish ${formData.category} Product`}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
};

const inputStyle = {
  padding: '12px',
  background: '#09090b',
  border: '1px solid #27272a',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '15px',
  outline: 'none'
};

export default AddProduct;