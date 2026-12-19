import { Link } from "react-router-dom";
import "../styles/product.css";
import { optimizedImageUrl } from '../utils/optimizedImageUrl';

const ProductCard = ({ product, compact = false })=>{
    const rawRating = Number(product.rating);
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(0, rawRating)) : 0;
    const numReviews = Number(product.numReviews) || 0;
    const hasRating = rating > 0 || numReviews > 0;
    const content = (
        <>
            <img
                src={optimizedImageUrl(product.imageUrl, 640)}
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
        return <article className="product-card product-card-featured">{content}</article>;
    }

    return(
        <Link
            className={`product-card${compact ? ' product-card-featured' : ''}`}
            to={`/products/${product._id}`}
            aria-label={`View ${product.name} product details`}
        >
            {content}
        </Link>
    );
};
export default ProductCard;