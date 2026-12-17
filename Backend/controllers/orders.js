const Order = require('../models/orders');
const sendEmail = require('../utils/sendEmail');
const createInvoicePdf = require('../utils/createInvoicePdf');

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

const formatOrderAmount = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

const renderOrderProducts = (items) => items.map(({ product, quantity, price }) => {
  if (!product) {
    return '';
  }

  const image = [product.imageUrl, ...(product.galleryImages || []).map((galleryImage) => galleryImage.url)]
    .find((url) => {
      try {
        return new URL(url).protocol === 'https:';
      } catch {
        return false;
      }
    });
  const productPhoto = image
    ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" width="120" style="display:block;width:120px;height:auto;border-radius:6px;" />`
    : '';
  const unitPrice = Number(price || 0);

  return `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${productPhoto}</td>
      <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(product.name)}</td>
      <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:center;">${escapeHtml(quantity)}</td>
      <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatOrderAmount(unitPrice)}</td>
      <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatOrderAmount(unitPrice * Number(quantity || 0))}</td>
    </tr>
  `;
}).join('');

const renderShippingAddress = (address) => [
  address.fullName,
  address.street,
  address.city,
  address.postalcode,
  address.country
].filter(Boolean).map(escapeHtml).join(', ');

const renderOrderConfirmation = (order, customerName) => `
  <div style="font-family:Arial,sans-serif;color:#18181b;line-height:1.5;">
    <h2>Order confirmed</h2>
    <p>Dear ${escapeHtml(customerName)}, thank you for shopping with WearValut. Your order was placed successfully.</p>
    <p>
      <b>Order ID:</b> ${escapeHtml(order._id)}<br />
      <b>Total:</b> ${formatOrderAmount(order.totalAmount)}<br />
      <b>Shipping address:</b> ${renderShippingAddress(order.address)}
    </p>
    <h3>Order items</h3>
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="padding:12px;text-align:left;">Photo</th>
          <th style="padding:12px;text-align:left;">Product</th>
          <th style="padding:12px;text-align:center;">Qty</th>
          <th style="padding:12px;text-align:right;">Price</th>
          <th style="padding:12px;text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>${renderOrderProducts(order.items)}</tbody>
    </table>
    <p>We will notify you when your order is shipped.</p>
    <p>Best regards,<br /><b>WearValut Team</b></p>
  </div>
`;

const createOrder = async (req, res) => {
  try {
    const { items, totalAmount, address, paymentId } = req.body;
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(Number(totalAmount)) ||
      Number(totalAmount) <= 0 ||
      !address ||
      !paymentId
    ) {
      return res.status(400).json({ message: 'invalid order data' });
    }

    const order = new Order({
      user: req.user._id,
      items,
      totalAmount,
      address,
      paymentId
    });

    await order.save();
    await order.populate('items.product', 'name imageUrl galleryImages');

    let emailSent = false;
    let emailErrorMessage = '';
    if (!req.user.email) {
      emailErrorMessage = 'Customer email address is missing.';
      console.error(`Cannot send order confirmation for order ${order._id}: customer email is missing.`);
    } else {
      try {
        await sendEmail({
          email: req.user.email,
          subject: 'Order Created Successfully - WearValut',
          message: renderOrderConfirmation(order, req.user.name || 'Customer')
        });
        emailSent = true;
      } catch (emailError) {
        emailErrorMessage = emailError.message;
        console.error(`Failed to send order confirmation to ${req.user.email}:`, emailError.message);
      }
    }

    res.status(201).json({
      message: 'Order created successfully.',
      emailSent,
      emailError: emailSent ? null : emailErrorMessage
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: 'error creating order', error });
  }
};


const myOrders = async (req, res) => {
    try {
        // 'items.productId' ऐवजी 'items.product' वापरले आहे
        const orders = await Order.find({ user: req.user._id })
            .populate('items.product', 'name price');

        res.json(orders);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Error fetching orders', error: error.message });
    }
};

const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({}).populate('user', 'id name')
        res.json(orders);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: 'error fetching orders.', error });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
    const normalizedStatus = typeof status === 'string' ? status.trim().toLowerCase() : '';
    const allowedStatuses = ['pending', 'shipped', 'delivered'];

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

        const order = await Order.findById(req.params.id)
            .populate('user', 'name email')
            .populate('items.product', 'name imageUrl galleryImages');
        if (!order) {
          return res.status(404).json({ message: 'Order not found' });
        }
        const shouldSendStatusEmail = order.status !== normalizedStatus;
        order.status = normalizedStatus;
        await order.save();

        let emailSent = null;
        if (shouldSendStatusEmail) {
          if (!order.user?.email) {
            console.error(`Cannot send status notification for order ${order._id}: customer email is missing.`);
            return res.json({
              message: 'Order status updated.',
              order,
              emailSent: false,
              emailError: 'Customer email address is missing.'
            });
          }

          const address = order.address || {};
          const shippingAddress = [
            address.street,
            address.city,
            address.postalcode,
            address.country
          ].filter(Boolean).join(', ');
          const customerName = order.user?.name || address.fullName || 'Customer';
          const productNames = order.items
              .map(item => item.product?.name || 'Product')
              .join(', ');
          const isDelivered = normalizedStatus === 'delivered';
          const statusLabel = normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1);
          const productPhotos = renderOrderProducts(order.items);
          const message = `
            <h3>Dear ${escapeHtml(customerName)},</h3>
            <p>Your order status is now <b>${escapeHtml(statusLabel)}</b>.</p>
            <ul>
              <li><b>Order ID:</b> ${escapeHtml(order._id)}</li>
              <li><b>Total Amount:</b> ${formatOrderAmount(order.totalAmount)}</li>
              <li><b>Shipping Address:</b> ${escapeHtml(shippingAddress || 'Not provided')}</li>
              <li><b>Products:</b> ${escapeHtml(productNames || 'Not available')}</li>
            </ul>
            ${productPhotos}
            <p>Thank you for shopping with WearValut.</p>
            <p>Best Regards,<br/><b>WearValut Team</b></p>
          `;

          try {
            let attachments = [];
            if (isDelivered) {
              try {
                attachments = [{
                  filename: `WearValut-Invoice-${order._id}.pdf`,
                  content: await createInvoicePdf(order),
                  contentType: 'application/pdf'
                }];
              } catch (invoiceError) {
                console.error(`Could not create invoice attachment for order ${order._id}:`, invoiceError.message);
              }
            }
            await sendEmail({
              email: order.user?.email,
              subject: `Your WearValut Order Status: ${statusLabel}`,
              message,
              attachments
            });
            emailSent = true;
          } catch (emailError) {
            emailSent = false;
            console.error(`Failed to send ${normalizedStatus} notification for order ${order._id}:`, emailError.message);
          }
        }

        return res.json({ message: 'Order status updated.', order, emailSent });
    } catch (error) {
        res.status(500).json({ message: 'Error updating order status..', error });
    }
};

module.exports = { updateOrderStatus, createOrder, myOrders, getOrders };