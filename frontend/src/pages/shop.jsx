import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/Product';
import { ProductGridSkeleton } from '../components/Skeletons';
import '../styles/product.css';
import { API_BASE_URL } from '../config';

const Shop = () => {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const category = searchParams.get('category')?.toLowerCase();
  const categoryLabels = {
    men: 'Mens',
    women: 'Womens',
    wedding: 'Wedding Wear',
    traditional: 'Traditional Wear',
    'ethnic wear': 'Ethnic Wear',
    shirt: 'Shirt',
    pants: 'Pants',
    kurti: 'Kurties',
    't-shirt': 'T-Shirts',
    saree: 'Sarees',
    'one piece': 'One Piece',
    leggings: 'Leggings',
    dupatta: 'Dupatta',
    jewellery: 'Jewellery',
    blouses: 'Blouses',
    top: 'Top',
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/products`);
        if (!res.ok) throw new Error(`Could not load products (${res.status})`);
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Could not load products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase());
    const productCategory = product.category?.toLowerCase() || '';
    const matchesCategory = !category || (
      category === 'men'
        ? productCategory.includes('men') && !productCategory.includes('women')
        : category === 'women'
          ? productCategory.includes('women')
          : category === 'wedding'
            ? productCategory.includes('ethnic wear') || productCategory.includes('saree')
            : category === 'traditional'
              ? productCategory.includes('saree')
                || productCategory.includes('kurti')
                || productCategory.includes('ethnic wear')
            : productCategory.includes(category)
    );
    return matchesSearch && matchesCategory;
  });
  const traditionalProductGroups = category === 'traditional'
    ? [
      { value: 'saree', label: 'Sarees' },
      { value: 'kurti', label: 'Kurties' },
      { value: 'ethnic wear', label: 'Ethnic Wear' }
    ].map((group) => ({
      ...group,
      products: filteredProducts
        .filter((product) => product.category?.toLowerCase().includes(group.value))
        .slice(0, 4)
    })).filter((group) => group.products.length > 0)
    : [];

  return (
    <div className="shop-container">
      <h2>{category ? `${categoryLabels[category] || category} Products` : 'All Products'}</h2>
      <input 
        type="text" 
        placeholder="Search products..." 
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-bar"
      />
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : category === 'traditional' ? (
        <div className="traditional-product-groups">
          {traditionalProductGroups.map((group) => (
            <section key={group.value} className="traditional-product-group">
              <h3>{group.label}</h3>
              <div className="product-grid">
                {group.products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Shop;
