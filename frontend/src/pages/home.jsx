import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '../components/Product';
import { ProductGridSkeleton } from '../components/Skeletons';
import { API_BASE_URL } from '../config';
import { optimizedImageUrl } from '../utils/optimizedImageUrl';

const shoppingBenefits = [
  {
    title: 'Cash on Delivery',
    description: 'Pay when your order arrives',
    icon: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18M7 15h3" />
        <circle cx="17" cy="15" r="2" />
      </>
    )
  },
  {
    title: '7-Day Easy Return',
    description: 'No questions asked policy',
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18M8 14h3M16 15a3 3 0 0 1-5 2" />
        <path d="m11 17 0 3 3-1" />
      </>
    )
  },
  {
    title: '100% Authentic Silk',
    description: 'Certified pure silk weave',
    icon: (
      <>
        <path d="m12 3 2.5 2 3.2-.2.8 3.1 2.5 2-1.4 2.9.4 3.2-3 1.2-1.7 2.7-3.1-1-3.1 1-1.7-2.7-3-1.2.4-3.2-1.4-2.9 2.5-2 .8-3.1L9.5 5z" />
        <circle cx="12" cy="11.5" r="3.5" />
        <path d="m10.5 11.5 1 1 2-2" />
      </>
    )
  },
  {
    title: 'Secure UPI Payment',
    description: 'Instant safe checkout & cards',
    icon: (
      <>
        <path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z" />
        <path d="M8 9h6M8 12h4M8 15h3" />
        <rect x="15" y="13" width="6" height="7" rx="1.5" />
        <path d="M16.5 13v-1a1.5 1.5 0 0 1 3 0v1" />
      </>
    )
  }
];

const customerReviews = [
  {
    name: 'Priya Deshmukh',
    product: 'Paithani Saree',
    initials: 'PD',
    text: 'The Paithani saree is absolutely stunning! The zari work is intricate and the mulberry silk feels so rich. Truly premium quality.'
  },
  {
    name: 'Rohan Kulkarni',
    product: 'Casual Shirt',
    initials: 'RK',
    text: 'Superb quality on the cotton shirts. Breathable, sharp tailoring, and fits perfectly. Will definitely buy more for everyday wear.'
  },
  {
    name: 'Sneha Patil',
    product: 'Banarasi Silk Saree',
    initials: 'SP',
    text: "Bought the Banarasi silk saree for a family wedding, and the compliments haven't stopped! Beautiful drape and vibrant colors."
  }
];

const shoppingOccasions = [
  { title: 'Wedding Wear', image: '/wedding-wear.webp', category: 'wedding' },
  { title: 'Office Formals', image: '/office-formals.webp', category: 'shirt' },
  { title: 'Casual Everyday', image: '/casual-everyday.webp', category: 't-shirt' }
];

const heritageHighlights = [
  {
    title: 'Authentic Weaves',
    description: 'We partner directly with traditional weaver families across Paithani, Varanasi, and Kanchipuram to bring you genuine, certified handloom artistry.',
    badge: '100% Authentic Handloom',
    image: '/authentic-weaves.webp'
  },
  {
    title: 'Premium Quality',
    description: 'Every saree, kurta, and shirt goes through rigorous thread-count, colorfastness, and weave testing to ensure mulberry silk and breathable cotton that last generations.',
    badge: 'Tested & Certified Pure',
    image: '/premium-quality.webp'
  },
  {
    title: 'Sustainably Crafted',
    description: 'Empowering artisan communities with fair wages, sustainable practices, and ethical sourcing while keeping India\'s rich textile heritage vibrant and alive.',
    badge: 'Ethical Sourcing & Fair Trade',
    image: '/sustainably-crafted.webp'
  }
];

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

  const [initialCachedProducts] = useState(() => readHomeCache('wearvalut-featured-products-v2'));
  const [initialCachedDesign] = useState(() => readHomeCache('wearvalut-home-design'));
  const [products, setProducts] = useState(initialCachedProducts || []);
  const [loading, setLoading] = useState(!initialCachedProducts);
  const [heroImages, setHeroImages] = useState(initialCachedDesign?.heroImages || []);
  const [mostLovedProducts, setMostLovedProducts] = useState(initialCachedDesign?.mostLovedProducts || []);
  const [openingMostLovedIndex, setOpeningMostLovedIndex] = useState(null);
  const [mostLovedError, setMostLovedError] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');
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
  const activeHeroTitle = visibleHeroImages[currentHeroIndex]?.title || '';
  const isFestiveHero = /festive|wedding|heritage/i.test(activeHeroTitle)
    || (!/daily|casual|everyday/i.test(activeHeroTitle) && currentHeroIndex === 0);
  const isDesktopTraditionalHero = !isPhoneSize && currentHeroIndex === 0;
  const isDesktopSareesHero = !isPhoneSize && currentHeroIndex === 1;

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

    const fetchWebsiteDesign = async () => {
      try {
        const data = await fetchJson(`${API_BASE_URL}/api/website-design`);
        const nextHeroImages = (data.heroImages || data.heroVideos || []).slice(0, 3);
        const nextMostLovedProducts = (data.mostLovedProducts || []).slice(0, 3);
        const nextFeaturedProducts = (data.featuredProducts || [])
          .slice(0, 4)
          .filter((product) => product.name && product.imageUrl)
          .map((product, index) => ({
            _id: `featured-${index}`,
            name: product.name,
            imageUrl: product.imageUrl
          }));
        setHeroImages(nextHeroImages);
        setMostLovedProducts(nextMostLovedProducts);
        setProducts(nextFeaturedProducts);
        writeHomeCache('wearvalut-featured-products-v2', nextFeaturedProducts, 2 * 60 * 1000);
        writeHomeCache('wearvalut-home-design', {
          heroImages: nextHeroImages,
          mostLovedProducts: nextMostLovedProducts
        }, 5 * 60 * 1000);
      } catch (error) {
        console.error('Could not load hero images:', error);
      } finally {
        setLoading(false);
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

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    if (newsletterStatus === 'submitting') return;

    setNewsletterStatus('submitting');
    setNewsletterMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Subscription failed (${response.status}).`);
      }

      setNewsletterEmail('');
      setNewsletterStatus('success');
      setNewsletterMessage(data.message);
    } catch (error) {
      console.error('Could not subscribe to newsletter:', error);
      setNewsletterStatus('error');
      setNewsletterMessage(error.message || 'Could not save your subscription. Please try again later.');
    }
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
        <h1>Welcome to WearValut</h1>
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
                    <source
                      media="(max-width: 700px)"
                      srcSet={optimizedImageUrl(image.mobileUrl, 900)}
                    />
                  )}
                  <img
                    src={optimizedImageUrl(isPhoneSize ? image.mobileUrl : image.url, isPhoneSize ? 900 : 1920)}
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
            <Link
              className={`hero-cta ${isDesktopSareesHero ? 'hero-cta--sarees' : isFestiveHero ? 'hero-cta--festive' : 'hero-cta--daily'}`}
              aria-label={isDesktopTraditionalHero
                ? 'Shop Now - Traditional Wear'
                : isDesktopSareesHero
                  ? 'Shop Now - Sarees'
                  : isFestiveHero
                    ? 'Shop Now - Up to 40% Off'
                    : 'Shop Now'}
              to={isDesktopTraditionalHero
                ? '/shop?category=traditional'
                : isDesktopSareesHero
                ? '/shop?category=saree'
                : !isPhoneSize && currentHeroIndex === 2
                  ? '/shop?category=kurti'
                  : '/shop'}
            >
              {isDesktopSareesHero ? 'Shop Now' : null}
            </Link>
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
                      src={optimizedImageUrl(product.imageUrl, 640)}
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
              ? '/shirts-category.webp'
              : category.value === 'pants'
                ? '/pants-category.webp'
                : category.value === 'kurti'
                  ? '/kurtis-category.webp'
                  : category.value === 't-shirt'
                    ? '/tshirts-category.webp'
                    : category.value === 'saree'
                      ? '/sarees-category.webp'
                      : category.value === 'ethnic wear'
                        ? '/ethnic-wear-category.webp'
                        : category.value === 'one piece'
                          ? '/one-piece-category.webp'
                          : category.value === 'dupatta'
                            ? '/dupatta-category.webp'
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
                      src={optimizedImageUrl(categoryImage, 480)}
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
            <ProductCard key={product._id} product={product} compact />
          ))}
        </div>
      )}
      <section className="shopping-benefits" aria-label="Shopping benefits">
        {shoppingBenefits.map((benefit) => (
          <article className="shopping-benefit-card" key={benefit.title}>
            <svg
              className="shopping-benefit-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {benefit.icon}
            </svg>
            <h3>{benefit.title}</h3>
            <p>{benefit.description}</p>
          </article>
        ))}
      </section>
      <section className="customer-reviews-section" aria-labelledby="customer-reviews-title">
        <h2 id="customer-reviews-title">
          Customer <span>Reviews</span>
        </h2>
        <p className="customer-reviews-subtitle">What our customers say about us</p>
        <div className="customer-reviews-grid">
          {customerReviews.map((review) => (
            <article className="customer-review-card" key={review.name}>
              <div className="customer-review-name">
                <h3>{review.name}</h3>
                <svg viewBox="0 0 24 24" aria-label="Verified customer" role="img">
                  <path d="M12 2.5 14.7 4l3.1-.1 1 3 2.5 1.9-.9 3.1.9 3.1-2.5 1.9-1 3-3.1-.1L12 21.5 9.3 20l-3.1.1-1-3-2.5-1.9.9-3.1-.9-3.1L5.2 7l1-3L9.3 4z" />
                  <path d="m8.8 12.2 2.1 2.1 4.4-4.5" />
                </svg>
              </div>
              <div className="customer-review-stars" aria-label="5 out of 5 stars">★★★★★</div>
              <p className="customer-review-text">{review.text}</p>
              <div className="customer-review-buyer">
                <span className="customer-review-avatar" aria-hidden="true">{review.initials}</span>
                <span><strong>Verified Buyer</strong><span aria-hidden="true"> · </span>{review.product}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="shop-occasion-section" aria-labelledby="shop-occasion-title">
        <h2 id="shop-occasion-title">Shop by <span>Occasion</span></h2>
        <div className="shop-occasion-grid">
          {shoppingOccasions.map((occasion) => (
            <div className="shop-occasion-card" key={occasion.title}>
              <div className="shop-occasion-image">
                {occasion.image ? (
                  <img
                    className="shop-occasion-photo"
                    src={occasion.image}
                    alt={occasion.title}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="shop-occasion-placeholder" aria-hidden="true">
                    {occasion.title.charAt(0)}
                  </span>
                )}
                <div className="shop-occasion-content">
                  <h3>{occasion.title}</h3>
                  <Link
                    className="shop-occasion-explore"
                    to={`/shop?category=${encodeURIComponent(occasion.category)}`}
                  >
                    Explore <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="heritage-section" aria-labelledby="heritage-title">
        <span className="heritage-eyebrow">THE WEARVALUT HERITAGE</span>
        <h2 id="heritage-title">Our Craft &amp; <span>Heritage</span></h2>
        <p className="heritage-subtitle">
          Preserving authentic Indian weaving traditions and delivering pure luxury to your doorstep.
        </p>
        <div className="heritage-grid">
          {heritageHighlights.map((highlight) => (
            <article className="heritage-card" key={highlight.title}>
              <h3>{highlight.title}</h3>
              <img
                className="heritage-photo"
                src={highlight.image}
                alt={highlight.title}
                loading="lazy"
                decoding="async"
              />
              <p>{highlight.description}</p>
              <span className="heritage-badge">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8 12 2.5 2.5L16.5 8" />
                </svg>
                {highlight.badge}
              </span>
            </article>
          ))}
        </div>
        <div className="heritage-trust" aria-label="WearValut heritage statistics">
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.8 2.9 8.4 7 10 4.1-1.6 7-5.2 7-10V6z" /><path d="m9 12 2 2 4-5" /></svg>
            Trusted by 50,000+ Happy Customers Across India
          </span>
          <span className="heritage-rating" aria-label="4.8 average rating">
            <span aria-hidden="true">★★★★★</span> 4.8 Average Rating
          </span>
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M8.5 11.5 7 20l5-2 5 2-1.5-8.5" /></svg>
            Certified Quality
          </span>
        </div>
      </section>
      <section className="newsletter-section" aria-labelledby="newsletter-title">
        <span className="newsletter-badge">SUBSCRIBE &amp; STAY UPDATED</span>
        <h2 id="newsletter-title">Stay in the Loop</h2>
        <p>Get the latest Indian ethnic wear collections, exclusive offers, and styling tips.</p>
        <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
          <input
            type="email"
            name="email"
            autoComplete="email"
            aria-label="Email address"
            placeholder="Enter your email address"
            maxLength="254"
            required
            disabled={newsletterStatus === 'submitting'}
            value={newsletterEmail}
            onChange={(event) => setNewsletterEmail(event.target.value)}
          />
          <button type="submit" disabled={newsletterStatus === 'submitting'}>
            {newsletterStatus === 'submitting' ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
        {newsletterMessage && (
          <p
            className={`newsletter-message newsletter-message--${newsletterStatus}`}
            role={newsletterStatus === 'error' ? 'alert' : 'status'}
          >
            {newsletterMessage}
          </p>
        )}
        <p className="newsletter-consent">By subscribing, you agree to receive email updates from WearValut.</p>
      </section>
    </div>
  );
};

export default Home;
