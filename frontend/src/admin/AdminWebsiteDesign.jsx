import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import AddProduct from './AddProduct';

const AdminWebsiteDesign = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [images, setImages] = useState([null, null, null]);
  const [mobileImages, setMobileImages] = useState([null, null, null]);
  const [currentImages, setCurrentImages] = useState(['', '', '']);
  const [currentMobileImages, setCurrentMobileImages] = useState(['', '', '']);
  const [removedMobile, setRemovedMobile] = useState([]);
  const [titles, setTitles] = useState(['', '', '']);
  const [removed, setRemoved] = useState([]);
  const [desktopPreviews, setDesktopPreviews] = useState(['', '', '']);
  const [mobilePreviews, setMobilePreviews] = useState(['', '', '']);
  const [mostLovedProducts, setMostLovedProducts] = useState([]);
  const [removedMostLoved, setRemovedMostLoved] = useState([]);
  const [savingMostLoved, setSavingMostLoved] = useState(false);
  const [mostLovedMessage, setMostLovedMessage] = useState('');
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [removedFeatured, setRemovedFeatured] = useState([]);
  const [savingFeatured, setSavingFeatured] = useState(false);
  const [featuredMessage, setFeaturedMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [openSection, setOpenSection] = useState('hero');

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }

    const fetchDesign = async () => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(`${API_BASE_URL}/api/website-design`, { signal: controller.signal });
        if (!res.ok) throw new Error('Could not load website design');
        const data = await res.json();
        const heroImages = data.heroImages || data.heroVideos || [];
        setCurrentImages([
          heroImages[0]?.url || '',
          heroImages[1]?.url || '',
          heroImages[2]?.url || ''
        ]);
        setCurrentMobileImages([
          heroImages[0]?.mobileUrl || '',
          heroImages[1]?.mobileUrl || '',
          heroImages[2]?.mobileUrl || ''
        ]);
        setTitles([
          heroImages[0]?.title || '',
          heroImages[1]?.title || '',
          heroImages[2]?.title || ''
        ]);
        setMostLovedProducts(Array.from({ length: 3 }, (_, index) => ({
          name: data.mostLovedProducts?.[index]?.name || '',
          imageUrl: data.mostLovedProducts?.[index]?.imageUrl || '',
          imagePublicId: data.mostLovedProducts?.[index]?.imagePublicId || '',
          description: data.mostLovedProducts?.[index]?.description || '',
          rating: data.mostLovedProducts?.[index]?.rating ?? 0,
          mrp: data.mostLovedProducts?.[index]?.mrp || '',
          image: null,
          preview: ''
        })));
        setFeaturedProducts(Array.from({ length: 4 }, (_, index) => ({
          name: data.featuredProducts?.[index]?.name || '',
          imageUrl: data.featuredProducts?.[index]?.imageUrl || '',
          imagePublicId: data.featuredProducts?.[index]?.imagePublicId || '',
          image: null,
          preview: ''
        })));
      } catch (error) {
        setMessage(error.message);
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
      }
    };
    fetchDesign();

  }, [user, navigate]);

  const selectImage = (index, file) => {
    setImages((existing) => existing.map((item, itemIndex) => itemIndex === index ? file : item));
    setRemoved((existing) => existing.filter((item) => item !== index));
    if (!file) {
      setDesktopPreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? '' : preview));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDesktopPreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? String(reader.result) : preview));
    reader.readAsDataURL(file);
  };

  const selectMobileImage = (index, file) => {
    setMobileImages((existing) => existing.map((item, itemIndex) => itemIndex === index ? file : item));
    setRemovedMobile((existing) => existing.filter((item) => item !== index));
    if (!file) {
      setMobilePreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? '' : preview));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setMobilePreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? String(reader.result) : preview));
    reader.readAsDataURL(file);
  };

  const removeImage = (index) => {
    setImages((existing) => existing.map((item, itemIndex) => itemIndex === index ? null : item));
    setRemoved((existing) => existing.includes(index) ? existing : [...existing, index]);
    setCurrentImages((existing) => existing.map((url, itemIndex) => itemIndex === index ? '' : url));
    setDesktopPreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? '' : preview));
  };

  const removeMobileImage = (index) => {
    setMobileImages((existing) => existing.map((item, itemIndex) => itemIndex === index ? null : item));
    setRemovedMobile((existing) => existing.includes(index) ? existing : [...existing, index]);
    setCurrentMobileImages((existing) => existing.map((url, itemIndex) => itemIndex === index ? '' : url));
    setMobilePreviews((existing) => existing.map((preview, itemIndex) => itemIndex === index ? '' : preview));
  };

  const saveHeroImages = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const formData = new FormData();
      images.forEach((file, index) => {
        if (file) formData.append(`heroImage${index}`, file);
      });
      mobileImages.forEach((file, index) => {
        if (file) formData.append(`heroMobileImage${index}`, file);
      });
      titles.forEach((title, index) => formData.append(`heroTitle${index}`, title));
      formData.append('removeHeroImages', removed.join(','));
      formData.append('removeHeroMobileImages', removedMobile.join(','));

      const res = await fetch(`${API_BASE_URL}/api/website-design`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${user.token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not save website design');

      setCurrentImages([
        data.heroImages?.[0]?.url || '',
        data.heroImages?.[1]?.url || '',
        data.heroImages?.[2]?.url || ''
      ]);
      setCurrentMobileImages([
        data.heroImages?.[0]?.mobileUrl || '',
        data.heroImages?.[1]?.mobileUrl || '',
        data.heroImages?.[2]?.mobileUrl || ''
      ]);
      setTitles([
        data.heroImages?.[0]?.title || '',
        data.heroImages?.[1]?.title || '',
        data.heroImages?.[2]?.title || ''
      ]);
      setImages([null, null, null]);
      setMobileImages([null, null, null]);
      setRemoved([]);
      setRemovedMobile([]);
      setDesktopPreviews(['', '', '']);
      setMobilePreviews(['', '', '']);
      setMessage('Hero images saved successfully.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const selectMostLovedImage = (index, file) => {
    setMostLovedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, image: file, preview: '' } : product
    )));
    setRemovedMostLoved((existing) => existing.filter((item) => item !== index));
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setMostLovedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, preview: String(reader.result) } : product
    )));
    reader.readAsDataURL(file);
  };

  const removeMostLovedImage = (index) => {
    setMostLovedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, image: null, imageUrl: '', imagePublicId: '', preview: '' } : product
    )));
    setRemovedMostLoved((existing) => existing.includes(index) ? existing : [...existing, index]);
  };

  const saveMostLovedProducts = async (event) => {
    event.preventDefault();
    setSavingMostLoved(true);
    setMostLovedMessage('');

    try {
      mostLovedProducts.forEach((product, index) => {
        const rating = Number(product.rating);
        const mrp = Number(product.mrp);
        if (!product.name.trim()) {
          throw new Error(`Please add a name for product ${index + 1}.`);
        }
        if (!product.image && !product.imageUrl) {
          throw new Error(`Please add a photo for product ${index + 1}.`);
        }
        if (!product.description.trim()) {
          throw new Error(`Please add a description for product ${index + 1}.`);
        }
        if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
          throw new Error(`Rating for product ${index + 1} must be between 0 and 5.`);
        }
        if (!Number.isFinite(mrp) || mrp <= 0) {
          throw new Error(`Please enter a valid MRP for product ${index + 1}.`);
        }
      });

      const formData = new FormData();
      mostLovedProducts.forEach((product, index) => {
        if (product.image) formData.append(`mostLovedImage${index}`, product.image);
        formData.append(`mostLovedName${index}`, product.name);
        formData.append(`mostLovedDescription${index}`, product.description);
        formData.append(`mostLovedRating${index}`, String(product.rating));
        formData.append(`mostLovedMrp${index}`, String(product.mrp));
      });
      formData.append('removeMostLovedImages', removedMostLoved.join(','));

      const res = await fetch(`${API_BASE_URL}/api/website-design`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${user.token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not save Most Loved Products');

      setMostLovedProducts(Array.from({ length: 3 }, (_, index) => ({
        name: data.mostLovedProducts?.[index]?.name || '',
        imageUrl: data.mostLovedProducts?.[index]?.imageUrl || '',
        imagePublicId: data.mostLovedProducts?.[index]?.imagePublicId || '',
        description: data.mostLovedProducts?.[index]?.description || '',
        rating: data.mostLovedProducts?.[index]?.rating ?? 0,
        mrp: data.mostLovedProducts?.[index]?.mrp || '',
        image: null,
        preview: ''
      })));
      setRemovedMostLoved([]);
      setMostLovedMessage('Most Loved Products saved successfully.');
    } catch (error) {
      setMostLovedMessage(error.message);
    } finally {
      setSavingMostLoved(false);
    }
  };

  const selectFeaturedImage = (index, file) => {
    setFeaturedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, image: file, preview: '' } : product
    )));
    setRemovedFeatured((existing) => existing.filter((item) => item !== index));
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setFeaturedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, preview: String(reader.result) } : product
    )));
    reader.readAsDataURL(file);
  };

  const removeFeaturedImage = (index) => {
    setFeaturedProducts((existing) => existing.map((product, productIndex) => (
      productIndex === index ? { ...product, image: null, imageUrl: '', imagePublicId: '', preview: '' } : product
    )));
    setRemovedFeatured((existing) => existing.includes(index) ? existing : [...existing, index]);
  };

  const saveFeaturedProducts = async (event) => {
    event.preventDefault();
    setSavingFeatured(true);
    setFeaturedMessage('');

    try {
      const formData = new FormData();
      featuredProducts.forEach((product, index) => {
        if (product.image) formData.append(`featuredImage${index}`, product.image);
        formData.append(`featuredName${index}`, product.name);
      });
      formData.append('removeFeaturedImages', removedFeatured.join(','));

      const res = await fetch(`${API_BASE_URL}/api/website-design`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${user.token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not save Featured Products');

      setFeaturedProducts(Array.from({ length: 4 }, (_, index) => ({
        name: data.featuredProducts?.[index]?.name || '',
        imageUrl: data.featuredProducts?.[index]?.imageUrl || '',
        imagePublicId: data.featuredProducts?.[index]?.imagePublicId || '',
        image: null,
        preview: ''
      })));
      setRemovedFeatured([]);
      setFeaturedMessage('Featured Products saved successfully.');
    } catch (error) {
      setFeaturedMessage(error.message);
    } finally {
      setSavingFeatured(false);
    }
  };


  return (
    <div style={{ maxWidth: '1000px', margin: '40px auto', padding: '30px', background: '#18181b', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '8px' }}>
        <h2 style={{ color: '#f97316', marginBottom: 0 }}>Website Design</h2>
      </div>
      <p style={{ color: '#a1a1aa', marginBottom: '25px' }}>Choose which parts of your storefront to customize.</p>
      {loading && <p role="status" style={{ color: '#a1a1aa', marginBottom: '16px' }}>Loading website design...</p>}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <button
          className="btn"
          type="button"
          aria-expanded={openSection === 'hero'}
          aria-controls="hero-banner"
          onClick={() => setOpenSection((current) => current === 'hero' ? null : 'hero')}
        >
          Hero Banners
        </button>
        <button
          className="btn"
          type="button"
          aria-expanded={openSection === 'most-loved'}
          aria-controls="most-loved-products"
          onClick={() => setOpenSection((current) => current === 'most-loved' ? null : 'most-loved')}
        >
          Most Loved Products
        </button>
        <button
          className="btn"
          type="button"
          aria-expanded={openSection === 'featured'}
          aria-controls="featured-products"
          onClick={() => setOpenSection((current) => current === 'featured' ? null : 'featured')}
        >
          Featured Products
        </button>
        <button
          className="btn"
          type="button"
          aria-expanded={openSection === 'add-products'}
          aria-controls="add-products"
          onClick={() => setOpenSection((current) => current === 'add-products' ? null : 'add-products')}
        >
          + Add Products
        </button>
      </div>

      <section className="admin-design-section" id="add-products" hidden={openSection !== 'add-products'} aria-label="Add Products" style={{ marginBottom: '24px', padding: '22px', borderRadius: '12px', border: '1px solid rgba(249, 115, 22, 0.35)', background: 'rgba(9, 9, 11, 0.55)' }}>
        <AddProduct />
      </section>

      <section className="admin-design-section" id="featured-products" hidden={openSection !== 'featured'} aria-labelledby="featured-products-title" style={{ marginBottom: '24px', padding: '22px', borderRadius: '12px', border: '1px solid rgba(249, 115, 22, 0.35)', background: 'rgba(9, 9, 11, 0.55)' }}>
        <h3 id="featured-products-title" style={{ marginBottom: '8px', color: '#f97316' }}>Featured Products</h3>
        <p style={{ color: '#a1a1aa', marginBottom: '20px' }}>Add up to 4 product photos and names for the homepage.</p>
        <form onSubmit={saveFeaturedProducts} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          {featuredProducts.map((product, index) => (
            <div key={`featured-${index}`} style={{ padding: '16px', borderRadius: '10px', border: '1px solid #3f3f46', background: '#09090b' }}>
              <h4 style={{ fontSize: '1rem', marginBottom: '12px' }}>Featured Product {index + 1}</h4>
              {(product.preview || product.imageUrl) && (
                <img src={product.preview || product.imageUrl} alt={`Featured product ${index + 1}`} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: '8px', marginBottom: '12px' }} />
              )}
              <label htmlFor={`featured-image-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Product photo</label>
              <input
                id={`featured-image-${index}`}
                type="file"
                accept="image/*"
                onChange={(event) => selectFeaturedImage(index, event.target.files?.[0] || null)}
                style={{ width: '100%', marginBottom: '12px', color: '#d4d4d8' }}
              />
              {(product.preview || product.imageUrl) && (
                <button type="button" className="btn" onClick={() => removeFeaturedImage(index)} style={{ width: '100%', marginBottom: '12px', background: '#991b1b' }}>
                  Remove Photo
                </button>
              )}
              <label htmlFor={`featured-name-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Product name</label>
              <input
                id={`featured-name-${index}`}
                type="text"
                value={product.name}
                maxLength={100}
                placeholder={`Featured product ${index + 1} name`}
                onChange={(event) => setFeaturedProducts((existing) => existing.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))}
                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
            </div>
          ))}
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
            <button className="btn" type="submit" disabled={savingFeatured}>{savingFeatured ? 'Saving...' : 'Save Featured Products'}</button>
            {featuredMessage && <span role="status" style={{ color: featuredMessage.includes('successfully') ? '#10b981' : '#f87171' }}>{featuredMessage}</span>}
          </div>
        </form>
      </section>


      <section className="admin-design-section" id="hero-banner" hidden={openSection !== 'hero'} aria-labelledby="hero-banner-title" style={{ padding: '22px', borderRadius: '12px', border: '1px solid rgba(249, 115, 22, 0.35)', background: 'rgba(9, 9, 11, 0.55)' }}>
        <h3 id="hero-banner-title" style={{ marginBottom: '8px', color: '#f97316' }}>Hero Banners</h3>
        <p style={{ color: '#a1a1aa', marginBottom: '20px' }}>PC/Desktop banners shown on computer screens. Phone banners shown only on mobile screens.</p>

        <form onSubmit={saveHeroImages} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          {[0, 1, 2].map((index) => (
            <div key={index} style={{ padding: '16px', borderRadius: '10px', border: '1px solid #3f3f46', background: '#09090b' }}>
              <h4 style={{ fontSize: '1rem', marginBottom: '12px' }}>Banner Image {index + 1}</h4>
              <label style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Banner title</label>
              <input
                type="text"
                value={titles[index]}
                maxLength={100}
                placeholder={`Title for banner ${index + 1}`}
                onChange={(event) => setTitles((existing) => existing.map((title, itemIndex) => itemIndex === index ? event.target.value : title))}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
              {(desktopPreviews[index] || currentImages[index]) && (
                <img src={desktopPreviews[index] || currentImages[index]} alt={`Hero banner ${index + 1}`} style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: '8px', marginBottom: '12px' }} />
              )}
              <label style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Desktop banner</label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => selectImage(index, event.target.files?.[0] || null)}
                style={{ width: '100%', color: '#d4d4d8' }}
              />
              {(desktopPreviews[index] || currentImages[index]) && (
                <button type="button" className="btn" onClick={() => removeImage(index)} style={{ width: '100%', marginTop: '12px', background: '#991b1b' }}>
                  Remove Image
                </button>
              )}
            </div>
          ))}

          <div style={{ gridColumn: '1 / -1', marginTop: '8px', padding: '20px', borderRadius: '10px', border: '1px solid #27272a', background: '#111113' }}>
            <h3 style={{ color: '#f97316', marginBottom: '6px' }}>Phone Banners</h3>
            <p style={{ color: '#a1a1aa', marginBottom: '16px' }}>Phone-size banner preview. Upload a portrait image for each banner.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
              {[0, 1, 2].map((index) => (
                <div key={`phone-${index}`} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #3f3f46', background: '#09090b', textAlign: 'center' }}>
                  <h4 style={{ fontSize: '1rem', marginBottom: '12px' }}>Phone Banner {index + 1}</h4>
                  {(mobilePreviews[index] || currentMobileImages[index]) && (
                    <img src={mobilePreviews[index] || currentMobileImages[index]} alt={`Phone hero banner ${index + 1}`} style={{ width: '100%', maxWidth: '220px', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: '10px', margin: '0 auto 12px', border: '4px solid #27272a' }} />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => selectMobileImage(index, event.target.files?.[0] || null)}
                    style={{ width: '100%', color: '#d4d4d8' }}
                  />
                  {(mobilePreviews[index] || currentMobileImages[index]) && (
                    <button type="button" className="btn" onClick={() => removeMobileImage(index)} style={{ width: '100%', marginTop: '12px', background: '#991b1b' }}>
                      Remove Phone Image
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
            <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Hero Banners'}</button>
            <button type="button" className="btn" style={{ background: '#3f3f46' }} onClick={() => navigate('/admin')}>Back to Dashboard</button>
            {message && <span role="status" style={{ color: message.includes('successfully') ? '#10b981' : '#f87171' }}>{message}</span>}
          </div>
        </form>
      </section>

      <section className="admin-design-section" id="most-loved-products" hidden={openSection !== 'most-loved'} aria-labelledby="most-loved-products-title" style={{ marginTop: '24px', padding: '22px', borderRadius: '12px', border: '1px solid rgba(249, 115, 22, 0.35)', background: 'rgba(9, 9, 11, 0.55)' }}>
        <h3 id="most-loved-products-title" style={{ marginBottom: '8px', color: '#f97316' }}>Most Loved Products</h3>
        <p style={{ color: '#a1a1aa', marginBottom: '20px' }}>Add the three products to feature below the hero banner.</p>
        <form onSubmit={saveMostLovedProducts} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          {mostLovedProducts.map((product, index) => (
            <div key={`most-loved-${index}`} style={{ padding: '16px', borderRadius: '10px', border: '1px solid #3f3f46', background: '#09090b' }}>
              <h4 style={{ fontSize: '1rem', marginBottom: '12px' }}>Product {index + 1}</h4>
              {(product.preview || product.imageUrl) && (
                <img src={product.preview || product.imageUrl} alt={`Most loved product ${index + 1}`} style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: '8px', marginBottom: '12px' }} />
              )}
              <label htmlFor={`most-loved-image-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Product photo</label>
              <input
                id={`most-loved-image-${index}`}
                type="file"
                accept="image/*"
                onChange={(event) => selectMostLovedImage(index, event.target.files?.[0] || null)}
                style={{ width: '100%', marginBottom: '12px', color: '#d4d4d8' }}
              />
              {(product.preview || product.imageUrl) && (
                <button type="button" className="btn" onClick={() => removeMostLovedImage(index)} style={{ width: '100%', marginBottom: '12px', background: '#991b1b' }}>
                  Remove Photo
                </button>
              )}
              <label htmlFor={`most-loved-name-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Product name</label>
              <input
                id={`most-loved-name-${index}`}
                type="text"
                value={product.name}
                maxLength={100}
                required
                onChange={(event) => setMostLovedProducts((existing) => existing.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
              <label htmlFor={`most-loved-description-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Description</label>
              <textarea
                id={`most-loved-description-${index}`}
                value={product.description}
                maxLength={500}
                rows={4}
                required
                onChange={(event) => setMostLovedProducts((existing) => existing.map((item, itemIndex) => itemIndex === index ? { ...item, description: event.target.value } : item))}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
              <label htmlFor={`most-loved-rating-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>Rating (0–5 stars)</label>
              <input
                id={`most-loved-rating-${index}`}
                type="number"
                min="0"
                max="5"
                step="0.5"
                required
                value={product.rating}
                onChange={(event) => setMostLovedProducts((existing) => existing.map((item, itemIndex) => itemIndex === index ? { ...item, rating: event.target.value } : item))}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
              <label htmlFor={`most-loved-mrp-${index}`} style={{ display: 'block', marginBottom: '6px', color: '#d4d4d8' }}>MRP (₹)</label>
              <input
                id={`most-loved-mrp-${index}`}
                type="number"
                min="0.01"
                step="0.01"
                required
                value={product.mrp}
                onChange={(event) => setMostLovedProducts((existing) => existing.map((item, itemIndex) => itemIndex === index ? { ...item, mrp: event.target.value } : item))}
                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
              />
            </div>
          ))}
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
            <button className="btn" type="submit" disabled={savingMostLoved}>{savingMostLoved ? 'Saving...' : 'Save Most Loved Products'}</button>
            {mostLovedMessage && <span role="status" style={{ color: mostLovedMessage.includes('successfully') ? '#10b981' : '#f87171' }}>{mostLovedMessage}</span>}
          </div>
        </form>
      </section>
    </div>
  );
};

export default AdminWebsiteDesign;
