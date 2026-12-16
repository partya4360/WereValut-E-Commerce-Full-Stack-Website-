import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '../components/Product';
import { ProductGridSkeleton } from '../components/Skeletons';
import { API_BASE_URL } from '../config';

const Home = () => {
  const readHomeCache = (key) => {
    try {
      const cached = sessionStorage.getItem(key);
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      if (!parsed.expiresAt || parsed.expiresAt < Date.now()) {
        sessionStorage.removeItem(key);
        return null;
      }
      return parsed.value;
    } catch {
      return null;
    }
  };

  const [initialCachedProducts] = useState(() => readHomeCache('werevalut-featured-products-v2'));
  const [initialCachedDesign] = useState(() => readHomeCache('werevalut-home-design'));
  const [products, setProducts] = useState(initialCachedProducts || []);
  const [loading, setLoading] = useState(!initialCachedProducts);
  const [heroImages, setHeroImages] = useState(initialCachedDesign?.heroImages || []);
  const [mostLovedProducts, setMostLovedProducts] = useState(initialCachedDesign?.mostLovedProducts || []);
  const [openingMostLovedIndex, setOpeningMostLovedIndex] = useState(null);
  const [mostLovedError, setMostLovedError] = useState('');
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const navigate = useNavigate();
  const [isPhoneSize, setIsPhoneSize] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  const touchStart = useRef(null);
  const categories = [
    { label: 'Shirts', value: 'shirt' },
    { label: 'Pants', value: 'pants' },
    { label: 'T-Shirts', value: 't-shirt' },
    { label: 'Ethnic Wear', value: 'ethnic wear' },
    { label: 'Sarees', value: 'saree' },
    { label: 'One Piece', value: 'one piece' },
    { label: 'Kurtis', value: 'kurti' },
    { label: 'Dupatta', value: 'dupatta' }
  ];

  useEffect(() => {
    const phoneMedia = window.matchMedia('(max-width: 700px)');
    const updatePhoneSize = (event) => setIsPhoneSize(event.matches);
    phoneMedia.addEventListener('change', updatePhoneSize);
    return () => phoneMedia.removeEventListener('change', updatePhoneSize);
  }, []);

  const visibleHeroImages = useMemo(
    () => heroImages.filter((image) => isPhoneSize ? Boolean(image.mobileUrl) : Boolean(image.url)),
    [heroImages, isPhoneSize]
  );
  const currentHeroIndex = visibleHeroImages.length
    ? activeHeroIndex % visibleHeroImages.length
    : 0;

  useEffect(() => {
    const writeHomeCache = (key, value, ttlMs) => {
      try {
        sessionStorage.setItem(key, JSON.stringify({
          expiresAt: Date.now() + ttlMs,
          value
        }));
      } catch {
        // Home content should still work when storage is unavailable.
      }
    };

    const fetchJson = async (url, timeoutMs = 2800) => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          cache: 'default',
          headers: { Accept: 'application/json' }
        });
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return await res.json();
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    const fetchProducts = async () => {
      try {
        const data = await fetchJson(`${API_BASE_URL}/api/products?limit=4`);
        const nextProducts = Array.isArray(data) ? data : [];
        setProducts(nextProducts);
        writeHomeCache('werevalut-featured-products-v2', nextProducts, 2 * 60 * 1000);
      } catch (error) {
        console.error('Could not load featured products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();

    const fetchWebsiteDesign = async () => {
      try {
        const data = await fetchJson(`${API_BASE_URL}/api/website-design`);
        const nextHeroImages = (data.heroImages || data.heroVideos || []).slice(0, 3);
        const nextMostLovedProducts = (data.mostLovedProducts || []).slice(0, 3);
        setHeroImages(nextHeroImages);
        setMostLovedProducts(nextMostLovedProducts);
        writeHomeCache('werevalut-home-design', {
          heroImages: nextHeroImages,
          mostLovedProducts: nextMostLovedProducts
        }, 5 * 60 * 1000);
      } catch (error) {
        console.error('Could not load hero images:', error);
      }
    };
    fetchWebsiteDesign();
  }, []);

  useEffect(() => {
    if (visibleHeroImages.length < 2) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveHeroIndex((index) => (index + 1) % visibleHeroImages.length);
    }, 6000);

    return () => window.clearInterval(intervalId);
  }, [visibleHeroImages.length]);

  const handleTouchStart = (event) => {
    touchStart.current = {
      x: event.changedTouches[0].clientX,
      y: event.changedTouches[0].clientY
    };
  };

  const handleTouchEnd = (event) => {
    if (!touchStart.current || visibleHeroImages.length < 2) return;

    const deltaX = event.changedTouches[0].clientX - touchStart.current.x;
    const deltaY = event.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.abs(deltaX) < 50 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    setActiveHeroIndex((index) => (
      deltaX < 0
        ? (index + 1) % visibleHeroImages.length
        : (index - 1 + visibleHeroImages.length) % visibleHeroImages.length
    ));
  };

  const handleTouchCancel = () => {
    touchStart.current = null;
  };

  const openMostLovedProduct = async (product, index) => {
    setOpeningMostLovedIndex(index);
    setMostLovedError('');

    try {
      const searchParams = new URLSearchParams({
        name: product.name,
        limit: '10'
      });
      if (/paithani|saree/i.test(product.name)) {
        searchParams.set('category', 'saree');
      }

      const response = await fetch(`${API_BASE_URL}/api/products?${searchParams}`);
      if (!response.ok) throw new Error(`Could not find product (${response.status})`);
      const matches = await response.json();
      const normalizedName = product.name.trim().toLowerCase();
      const matchingProduct = matches.find(
        (match) => match.name.trim().toLowerCase() === normalizedName
      ) || matches[0];

      if (!matchingProduct?._id) {
        throw new Error(`Could not find "${product.name}" in the product catalog.`);
      }

      navigate(`/products/${matchingProduct._id}`);
    } catch (error) {
      console.error('Could not open Most Loved product:', error);
      setMostLovedError(error.message);
    } finally {
      setOpeningMostLovedIndex(null);
    }
  };

  return (
    <div className="home-container">
      <header className="hero-intro">
        <h1>Welcome to WereValut</h1>
        <p>Discover the best products at unbeatable prices.</p>
      </header>
      <section
        className="hero-banner"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        {visibleHeroImages.length > 0 ? (
          <>
            <div className="hero-slides" aria-label="Featured store images">
              {visibleHeroImages.map((image, index) => (
                <picture
                  key={`${image.url}-${image.mobileUrl}-${index}`}
                  className={`hero-slide-image${index === currentHeroIndex ? ' is-active' : ''}`}
                >
                  {image.mobileUrl && (
                    <source media="(max-width: 700px)" srcSet={image.mobileUrl} />
                  )}
                  <img
                    src={isPhoneSize ? image.mobileUrl : image.url}
                    alt={image.title || `Hero banner ${index + 1}`}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                  />
                </picture>
              ))}
            </div>
            <div className="hero-banner-overlay" />
            <div className="hero-banner-content">
              {visibleHeroImages[currentHeroIndex]?.title && (
                <h2 className="hero-banner-title">{visibleHeroImages[currentHeroIndex].title}</h2>
              )}
            </div>
            {visibleHeroImages.length > 1 && (
              <div className="hero-slide-controls" aria-label="Choose banner image">
                {visibleHeroImages.map((image, index) => (
                  <button
                    key={`${image.url}-${image.mobileUrl}-${index}`}
                    type="button"
                    className={`hero-slide-dot${index === currentHeroIndex ? ' is-active' : ''}`}
                    onClick={() => setActiveHeroIndex(index)}
                    aria-label={`Show banner ${index + 1}`}
                    aria-current={index === currentHeroIndex ? 'true' : undefined}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="hero-banner-empty" />
        )}
      </section>
      {mostLovedProducts.some((product) => product.imageUrl) && (
        <section className="most-loved-section" aria-labelledby="most-loved-title">
          <h2 id="most-loved-title">Most Loved Products</h2>
          <div className="most-loved-grid">
            {mostLovedProducts.filter((product) => product.imageUrl).map((product, index) => {
              const rating = Number(product.rating) || 0;
              return (
                <button
                  className="most-loved-card"
                  key={`${product.imageUrl}-${index}`}
                  type="button"
                  onClick={() => openMostLovedProduct(product, index)}
                  disabled={openingMostLovedIndex !== null}
                  aria-label={`Open ${product.name || `Most loved product ${index + 1}`}`}
                  aria-busy={openingMostLovedIndex === index}
                >
                  <div className="most-loved-image-frame">
                    <img
                      className={`most-loved-image${index === 1 ? ' is-second' : ''}`}
                      src={product.imageUrl}
                      alt={product.name || `Most loved product ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="most-loved-details">
                    {product.name && <h3 className="most-loved-name">{product.name}</h3>}
                    <p className="most-loved-description">{product.description}</p>
                    <div className="most-loved-rating">
                      <span className="most-loved-stars" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className={rating >= star ? 'is-filled' : rating >= star - 0.5 ? 'is-half-filled' : ''}
                          >
                            ★
                          </span>
                        ))}
                      </span>
                      <span aria-label={`${rating} out of 5 stars`}>{rating.toFixed(1)} / 5</span>
                    </div>
                    <p className="most-loved-mrp">
                      <span>MRP</span>
                      ₹{Number(product.mrp || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          {mostLovedError && <p className="most-loved-error" role="alert">{mostLovedError}</p>}
        </section>
      )}
      <section className="shop-category-section" aria-labelledby="shop-category-title">
        <h2 id="shop-category-title">Shop by Category</h2>
        <div className="shop-category-grid">
          {categories.map((category) => {
            const matchingProduct = products.find((product) => (
              product.category?.toLowerCase().includes(category.value)
            ));
            const categoryImage = category.value === 'shirt'
              ? '/shirts-category.png'
              : category.value === 'pants'
                ? '/pants-category.png'
                : category.value === 'kurti'
                  ? '/kurtis-category.png'
                  : category.value === 't-shirt'
                    ? '/tshirts-category.png'
                    : category.value === 'saree'
                      ? '/sarees-category.png'
                      : category.value === 'ethnic wear'
                        ? '/ethnic-wear-category.png'
                        : category.value === 'one piece'
                          ? '/one-piece-category.png'
                          : category.value === 'dupatta'
                            ? '/dupatta-category.png'
              : matchingProduct?.imageUrl;
            return (
              <Link
                className="shop-category-card"
                to={`/shop?category=${encodeURIComponent(category.value)}`}
                key={category.value}
              >
                <div className="shop-category-image-wrap">
                  {categoryImage ? (
                    <img
                      className="shop-category-image"
                      src={categoryImage}
                      alt={category.label}
                      loading="lazy"
                    />
                  ) : (
                    <span className="shop-category-placeholder" aria-hidden="true">
                      {category.label.charAt(0)}
                    </span>
                  )}
                </div>
                <span className="shop-category-name">{category.label}</span>
              </Link>
            );
          })}
        </div>
      </section>
      <h2>Featured Products</h2>
      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : (
        <div className="product-grid">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;
