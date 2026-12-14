import { Link } from "react-router-dom";
import "../styles/product.css"
const ProductCard = ({ product})=>{
    return(
        <Link
            className="product-card"
            to={`/products/${product._id}`}
            aria-label={`View ${product.name} product details`}
        >
            <img src={product.imageUrl} alt={product.name} className="product-image" loading="lazy" decoding="async" />
            <div className="product-info">
                <h3 className="product-name">{product.name}</h3>
                <p className="product-price">${product.price.toFixed(2)}</p>
            </div>
        </Link>
    );
};
export default ProductCard;