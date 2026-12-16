import { Link } from "react-router-dom";
import "../styles/product.css"
const ProductCard = ({ product})=>{
    const rawRating = Number(product.rating);
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(0, rawRating)) : 0;
    const numReviews = Number(product.numReviews) || 0;
    const hasRating = rating > 0 || numReviews > 0;

    return(
        <Link
            className="product-card"
            to={`/products/${product._id}`}
            aria-label={`View ${product.name} product details`}
        >
            <img src={product.imageUrl} alt={product.name} className="product-image" loading="lazy" decoding="async" />
            <div className="product-info">
                <h3 className="product-name">{product.name}</h3>
                <div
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
                </div>
                <p className="product-price">${product.price.toFixed(2)}</p>
            </div>
        </Link>
    );
};
export default ProductCard;