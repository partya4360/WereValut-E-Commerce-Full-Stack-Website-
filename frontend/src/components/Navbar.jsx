import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import shoppingBagLogo from './shopping-bag-logo.png';
import '../styles/navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(null);
  const [dismissedDropdown, setDismissedDropdown] = useState(null);
  const [theme, setTheme] = useState(() => (
    localStorage.getItem('theme') === 'light' ? 'light' : 'dark'
  ));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    setMobileCategoryOpen(null);
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">
          <img className="navbar-brand-logo" src={shoppingBagLogo} alt="WearValut shopping bag logo" />
          WearValut
        </Link>
      </div>
      <div className="navbar-mobile-controls">
        <Link
          className="navbar-mobile-account"
          to={user ? '/profile' : '/login'}
          aria-label={user ? 'Profile' : 'Sign In'}
          title={user ? 'Profile' : 'Sign In'}
          onClick={() => {
            setMobileMenuOpen(false);
            setMobileCategoryOpen(null);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="8" r="4" />
            <path d="M5 21a7 7 0 0 1 14 0" />
          </svg>
        </Link>
        <button
          type="button"
          className="navbar-menu-toggle"
          onClick={() => {
            setMobileMenuOpen((isOpen) => !isOpen);
            setMobileCategoryOpen(null);
          }}
          aria-expanded={mobileMenuOpen}
          aria-controls="navbar-menu"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          <span aria-hidden="true">{mobileMenuOpen ? '×' : '☰'}</span>
        </button>
      </div>
      <div
        id="navbar-menu"
        className={`navbar-menu${mobileMenuOpen ? ' is-open' : ''}`}
        onClick={(event) => {
          if (event.target.closest('a')) {
            setMobileMenuOpen(false);
            setMobileCategoryOpen(null);
            const dropdown = event.target.closest('.navbar-dropdown');
            if (dropdown) setDismissedDropdown(dropdown.dataset.category);
          }
        }}
      >
        <ul className="navbar-links navbar-categories" aria-label="Shop categories">
          <li
            className={`navbar-dropdown${dismissedDropdown === 'men' ? ' is-dismissed' : ''}`}
            data-category="men"
            onMouseEnter={() => setDismissedDropdown(null)}
            onFocusCapture={() => setDismissedDropdown(null)}
          >
            <Link className="navbar-category-link" to="/shop?category=men">Mens</Link>
            <button
              type="button"
              className="navbar-mobile-category-toggle"
              onClick={() => setMobileCategoryOpen(mobileCategoryOpen === 'men' ? null : 'men')}
              aria-expanded={mobileCategoryOpen === 'men'}
              aria-controls="mens-categories"
            >
              Mens <span aria-hidden="true">{mobileCategoryOpen === 'men' ? '⌄' : '›'}</span>
            </button>
            <ul
              id="mens-categories"
              className={`navbar-dropdown-menu${mobileCategoryOpen === 'men' ? ' is-open' : ''}`}
              aria-label="Mens categories"
            >
              <li><Link to="/shop?category=shirt">Shirt</Link></li>
              <li><Link to="/shop?category=pants">Pants</Link></li>
              <li><Link to="/shop?category=t-shirt">T-Shirts</Link></li>
              <li><Link to="/shop?category=ethnic%20wear">Ethnic Wear</Link></li>
            </ul>
          </li>
          <li
            className={`navbar-dropdown${dismissedDropdown === 'women' ? ' is-dismissed' : ''}`}
            data-category="women"
            onMouseEnter={() => setDismissedDropdown(null)}
            onFocusCapture={() => setDismissedDropdown(null)}
          >
            <Link className="navbar-category-link" to="/shop?category=women">Womens</Link>
            <button
              type="button"
              className="navbar-mobile-category-toggle"
              onClick={() => setMobileCategoryOpen(mobileCategoryOpen === 'women' ? null : 'women')}
              aria-expanded={mobileCategoryOpen === 'women'}
              aria-controls="womens-categories"
            >
              Womens <span aria-hidden="true">{mobileCategoryOpen === 'women' ? '⌄' : '›'}</span>
            </button>
            <ul
              id="womens-categories"
              className={`navbar-dropdown-menu${mobileCategoryOpen === 'women' ? ' is-open' : ''}`}
              aria-label="Womens categories"
            >
              <li><Link to="/shop?category=saree">Sarees</Link></li>
              <li><Link to="/shop?category=kurti">Kurties</Link></li>
              <li><Link to="/shop?category=one%20piece">One Piece</Link></li>
              <li><Link to="/shop?category=dupatta">Dupatta</Link></li>
              <li><Link to="/shop?category=jewellery">Jewellery</Link></li>
              <li><Link to="/shop?category=blouses">Blouses</Link></li>
            </ul>
          </li>
        </ul>
        <ul className="navbar-links navbar-actions">
          <li><Link to="/about">Contact</Link></li>
          {user ? (
            <>
              <li className="navbar-desktop-account"><Link to="/profile">Hi, {user.name}</Link></li>
              {user.role === 'admin' && <li><Link to="/admin">Admin</Link></li>}
              <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
            </>
          ) : (
            <li className="navbar-desktop-account"><Link to="/login">Sign In</Link></li>
          )}
          <li className="navbar-theme-item">
            <button
              type="button"
              className="theme-toggle"
              onClick={() => {
                setMobileMenuOpen(false);
                setMobileCategoryOpen(null);
                setTheme(theme === 'dark' ? 'light' : 'dark');
              }}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
