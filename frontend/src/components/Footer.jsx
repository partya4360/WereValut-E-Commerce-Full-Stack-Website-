import { Link } from 'react-router-dom';

const footerCategories = [
  { label: 'Shirts', value: 'shirt' },
  { label: 'Pants', value: 'pants' },
  { label: 'Ethnic Wear', value: 'ethnic wear' },
  { label: 'Sarees', value: 'saree' },
  { label: 'Kurtis', value: 'kurti' },
  { label: 'Dupatta', value: 'dupatta' }
];

const Footer = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="site-footer-grid">
        <section className="site-footer-brand" aria-label="WereValut">
          <Link className="site-footer-logo" to="/">WereValut<span>.</span></Link>
          <p>Premium Indian ethnic and modern wear. Discover timeless styles crafted for every occasion.</p>
        </section>

        <nav className="site-footer-column" aria-label="Quick links">
          <h3>Quick Links</h3>
          <Link to="/about">About Us</Link>
          <Link to="/shop">Shop All</Link>
          <Link to="/return">Return Policy</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </nav>

        <nav className="site-footer-column" aria-label="Product categories">
          <h3>Categories</h3>
          {footerCategories.map((category) => (
            <Link
              key={category.value}
              to={`/shop?category=${encodeURIComponent(category.value)}`}
            >
              {category.label}
            </Link>
          ))}
        </nav>

        <nav className="site-footer-column" aria-label="Customer support">
          <h3>Customer Support</h3>
          <Link to="/profile">My Account</Link>
          <Link to="/return">Returns &amp; Refunds</Link>
          <Link to="/about">About WereValut</Link>
        </nav>

        <nav className="site-footer-column" aria-label="Connect with us">
          <h3>Connect With Us</h3>
          <a href="https://instagram.com/theshivanshvasuofficial" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://youtube.com/@shivanshvasu" target="_blank" rel="noreferrer">YouTube</a>
          <a href="https://whatsapp.com/channel/0029VbAWGE5ICVfcjjKTAS0B" target="_blank" rel="noreferrer">WhatsApp</a>
          <a href="https://www.linkedin.com/in/theshivanshvasu" target="_blank" rel="noreferrer">LinkedIn</a>
        </nav>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} WereValut. All rights reserved.</span>
        <span>Made for every occasion.</span>
      </div>
    </div>
  </footer>
);

export default Footer;
