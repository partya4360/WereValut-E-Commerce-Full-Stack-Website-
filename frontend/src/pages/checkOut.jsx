import { useState, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { clearCart } from '../redux/cartSlice';
import { API_BASE_URL } from '../config';

const createDemoPaymentId = () => `bypass_txn_${Date.now()}`;

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [address, setAddress] = useState({
    fullName: '', street: '', city: '', postalCode: '', country: ''
  });

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const submitOrder = async () => {
    if (cartItems.length === 0) {
      setSubmitError('Your cart is empty. Add products before placing an order.');
      return;
    }

    if (!user?.token) {
      navigate('/login');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const formattedItems = cartItems.map((item) => {
        const productId = item.productId || item.product || item._id || item.id;
        return {
          product: productId,
          quantity: Number(item.qty || item.quantity || 1),
          price: Number(item.price || 0)
        };
      });

      const formattedAddress = {
        fullName: address.fullName,
        street: address.street,
        city: address.city,
        postalcode: address.postalCode,
        country: address.country
      };

      const saveOrderRes = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({
          items: formattedItems,
          totalAmount: totalPrice,
          address: formattedAddress,
          paymentId: createDemoPaymentId()
        })
      });

      const data = await saveOrderRes.json();
      if (!saveOrderRes.ok) {
        throw new Error(data.message || 'Could not place your order. Please try again.');
      }

      dispatch(clearCart());
      navigate('/ordersuccess', {
        state: {
          emailSent: data.emailSent,
          email: data.emailSent ? user.email : '',
          emailError: data.emailError
        }
      });
    } catch (error) {
      console.error('Order submission failed:', error);
      setSubmitError(error.message || 'Could not place your order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitOrder();
  };

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Shipping Address</h3>
          <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
          <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
          <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
          <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({...address, postalCode: e.target.value})} />
          <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
          {cartItems.length === 0 && (
            <p role="status">Your cart is empty. Add products before placing an order.</p>
          )}
          {submitError && <p role="alert" style={{ color: '#ef4444' }}>{submitError}</p>}
          <div className="checkout-summary">
            <h4>Total to Pay: ₹{totalPrice.toFixed(2)}</h4>
            <button type="submit" className="btn" disabled={isSubmitting || cartItems.length === 0}>
              {isSubmitting ? 'Placing order...' : 'Place Order (Demo Mode)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;