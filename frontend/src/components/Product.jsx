import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import "../styles/product.css";
import { optimizedImageUrl } from '../utils/optimizedImageUrl';

const ProductCard = ({ product, compact = false })=>{
    const [isHovered, setIsHovered] = useState(false);
    const rawRating = Number(product.rating);
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(0, rawRating)) : 0;
    const numReviews = Number(product.numReviews) || 0;
    const hasRating = rating > 0 || numReviews > 0;
    const hoverImageUrl = typeof product.galleryImages?.[0] === 'string'
        ? product.galleryImages[0]
        : product.galleryImages?.[0]?.url;
    const displayImageUrl = isHovered && hoverImageUrl ? hoverImageUrl : product.imageUrl;

    useEffect(() => {
        if (!hoverImageUrl) return undefined;
        const preloadImage = new Image();
        preloadImage.src = optimizedImageUrl(hoverImageUrl, 640);
        return () => {
            preloadImage.onload = null;
            preloadImage.onerror = null;
        };
    }, [hoverImageUrl]);
    const content = (
        <>
            <img
                src={optimizedImageUrl(displayImageUrl, 640)}
                alt={product.name}
                className="product-image"
                loading="lazy"
                decoding="async"
            />
            <div className="product-info">
                <h3 className="product-name">{product.name}</h3>
                {!compact && <div
                    className="product-rating"
                    role="img"
                    aria-label={hasRating ? `${rating.toFixed(1)} out of 5 stars` : 'No ratings yet'}
                >
                    <span className="product-rating-stars" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <span
                                key={star}
                                className={rating >= star ? 'is-filled' : rating >= star - 0.5 ? 'is-half-filled' : ''}
                            >
                                ★
                            </span>
                        ))}
                    </span>
                    <span className="product-rating-value">
                        {hasRating ? `${rating.toFixed(1)} / 5` : 'No ratings'}
                    </span>
                </div>}
                {!compact && <p className="product-price">${product.price.toFixed(2)}</p>}
            </div>
        </>
    );

    if (compact) {
        return (
            <article
                className="product-card product-card-featured"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {content}
            </article>
        );
    }

    return(
        <Link
            className={`product-card${compact ? ' product-card-featured' : ''}`}
            to={`/products/${product._id}`}
            aria-label={`View ${product.name} product details`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {content}
        </Link>
    );
};
export default ProductCard;