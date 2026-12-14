import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from '../src/components/Navbar.jsx';
import Footer from './components/Footer.jsx';

const Home = lazy(() => import('./pages/home.jsx'));
const About = lazy(() => import('./pages/about.jsx'));
const Disclaimer = lazy(() => import('./pages/desclaimer.jsx'));
const ReturnPolicy = lazy(() => import('./pages/returnPolicy.jsx'));
const Register = lazy(() => import('./pages/register.jsx'));
const Login = lazy(() => import('./pages/login.jsx'));
const ProductDetail = lazy(() => import('./pages/productDetail.jsx'));
const Cart = lazy(() => import('./pages/cart.jsx'));
const Checkout = lazy(() => import('./pages/checkOut.jsx'));
const Shop = lazy(() => import('./pages/shop.jsx'));
const Profile = lazy(() => import('./pages/profile.jsx'));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard'));
const AddProduct = lazy(() => import('./admin/AddProduct'));
const AdminProducts = lazy(() => import('./admin/AdminProducts'));
const EditProduct = lazy(() => import('./admin/EditProduct'));
const AdminOrders = lazy(() => import('./admin/AdminOrders'));
const AdminUsers = lazy(() => import('./admin/AdminUsers'));
const AdminWebsiteDesign = lazy(() => import('./admin/AdminWebsiteDesign'));
const OrderSuccess = lazy(() => import('./pages/orderSuccess.jsx'));

function App() {
  return (
    <>
      <Router>
        <Navbar/>
        <main className="app-content">
          <Suspense fallback={<div className="page-loading" role="status">Loading page...</div>}>
            <Routes>
              <Route path="/" element={<Home/>}/>
              <Route path="/about" element={<About/>}/>
              <Route path="/return" element={<ReturnPolicy/>}/>
              <Route path="/disclaimer" element={<Disclaimer/>}/>
              <Route path="/login" element={<Login/>}/>
              <Route path="/register" element={<Register/>}/>
              <Route path="/products/:id" element={<ProductDetail/>}/>
              <Route path="/cart" element={<Cart/>}/>
              <Route path="/checkout" element={<Checkout/>}/>
              <Route path="/shop" element={<Shop/>}/>
              <Route path="/profile" element={<Profile/>}/>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/add-product" element={<AddProduct />} />
              <Route path="/admin/products" element={<AdminProducts />} />
              <Route path="/admin/edit-product/:id" element={<EditProduct />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/design" element={<AdminWebsiteDesign />} />
              <Route path="/ordersuccess" element={<OrderSuccess />} />
            </Routes>
          </Suspense>
        </main>
        <Footer/>
      </Router>
      
    </>
  );
};

export default App
