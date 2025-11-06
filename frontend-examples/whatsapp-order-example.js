/**
 * Frontend WhatsApp Order Integration Examples
 * 
 * This file shows how to integrate WhatsApp order notifications
 * in your frontend application.
 */

// ============================================
// Example 1: Basic Order (Automatic WhatsApp)
// ============================================

async function createOrderWithWhatsApp() {
  const orderData = {
    customer_name: "John Doe",
    customer_phone: "+919876543210",  // ← Include phone to send WhatsApp
    customer_location: "123 Main Street",
    items: [
      {
        sweet_id: 1,
        quantity: 2
      },
      {
        sweet_id: 3,
        quantity: 1
      }
    ]
  };

  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${yourAuthToken}`
      },
      body: JSON.stringify(orderData)
    });

    const order = await response.json();
    
    if (response.ok) {
      console.log('✅ Order created successfully!');
      console.log('📱 WhatsApp message sent automatically to:', orderData.customer_phone);
      return order;
    } else {
      console.error('❌ Order creation failed:', order.error);
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// ============================================
// Example 2: React Component
// ============================================

import React, { useState } from 'react';

function OrderForm() {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_location: '',
    items: []
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate phone number format
      if (!formData.customer_phone.startsWith('+')) {
        alert('Phone number must include country code (e.g., +919876543210)');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          customer_name: formData.customer_name,
          customer_phone: formData.customer_phone,
          customer_location: formData.customer_location,
          items: formData.items
        })
      });

      const order = await response.json();

      if (response.ok) {
        alert(`✅ Order #${order.order_id} created!\n📱 WhatsApp sent to ${formData.customer_phone}`);
        // Reset form
        setFormData({
          customer_name: '',
          customer_phone: '',
          customer_location: '',
          items: []
        });
      } else {
        alert(`Error: ${order.error}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="order-form">
      <div className="form-group">
        <label>Customer Name *</label>
        <input
          type="text"
          value={formData.customer_name}
          onChange={(e) => setFormData({...formData, customer_name: e.target.value})}
          required
        />
      </div>

      <div className="form-group">
        <label>Phone Number * 📱</label>
        <input
          type="tel"
          placeholder="+919876543210"
          value={formData.customer_phone}
          onChange={(e) => setFormData({...formData, customer_phone: e.target.value})}
          required
        />
        <small>Include country code (e.g., +91 for India)</small>
      </div>

      <div className="form-group">
        <label>Delivery Location</label>
        <input
          type="text"
          value={formData.customer_location}
          onChange={(e) => setFormData({...formData, customer_location: e.target.value})}
        />
      </div>

      {/* Items selection UI here */}
      
      <button type="submit" disabled={loading}>
        {loading ? 'Creating Order...' : 'Create Order & Send WhatsApp'}
      </button>
    </form>
  );
}

// ============================================
// Example 3: Phone Number Format Helper
// ============================================

/**
 * Formats phone number to international format
 * @param {string} phone - Phone number input
 * @returns {string} Formatted phone number with country code
 */
function formatPhoneNumber(phone) {
  // Remove all non-digit characters except +
  phone = phone.replace(/[^\d+]/g, '');
  
  // If no + sign, try to add default country code (India: +91)
  if (!phone.startsWith('+')) {
    // If starts with 0, remove it
    if (phone.startsWith('0')) {
      phone = phone.substring(1);
    }
    // Add default country code (you can make this configurable)
    phone = '+91' + phone;
  }
  
  return phone;
}

// Usage
const phone1 = formatPhoneNumber('9876543210');  // Returns: "+919876543210"
const phone2 = formatPhoneNumber('+919876543210'); // Returns: "+919876543210"
const phone3 = formatPhoneNumber('09876543210'); // Returns: "+919876543210"

// ============================================
// Example 4: Validation Helper
// ============================================

/**
 * Validates order data before submission
 * @param {object} orderData - Order data to validate
 * @returns {object} { valid: boolean, errors: string[] }
 */
function validateOrder(orderData) {
  const errors = [];

  // Validate customer name
  if (!orderData.customer_name || orderData.customer_name.trim().length === 0) {
    errors.push('Customer name is required');
  }

  // Validate phone number
  if (!orderData.customer_phone) {
    errors.push('Phone number is required for WhatsApp notification');
  } else if (!orderData.customer_phone.startsWith('+')) {
    errors.push('Phone number must include country code (e.g., +919876543210)');
  } else if (orderData.customer_phone.replace(/[^\d]/g, '').length < 10) {
    errors.push('Phone number must have at least 10 digits');
  }

  // Validate items
  if (!orderData.items || orderData.items.length === 0) {
    errors.push('At least one item is required');
  } else {
    orderData.items.forEach((item, index) => {
      if (!item.sweet_id) {
        errors.push(`Item ${index + 1}: Sweet ID is required`);
      }
      if (!item.quantity || item.quantity <= 0) {
        errors.push(`Item ${index + 1}: Quantity must be greater than 0`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Usage
const orderData = {
  customer_name: "John Doe",
  customer_phone: "+919876543210",
  items: [
    { sweet_id: 1, quantity: 2 }
  ]
};

const validation = validateOrder(orderData);
if (!validation.valid) {
  console.error('Validation errors:', validation.errors);
  // Show errors to user
} else {
  // Proceed with order creation
  createOrderWithWhatsApp();
}

// ============================================
// Example 5: Complete Order Flow with UI
// ============================================

class OrderManager {
  constructor(apiUrl, authToken) {
    this.apiUrl = apiUrl;
    this.authToken = authToken;
  }

  async createOrder(orderData) {
    // Validate first
    const validation = validateOrder(orderData);
    if (!validation.valid) {
      throw new Error(validation.errors.join(', '));
    }

    // Format phone number
    orderData.customer_phone = formatPhoneNumber(orderData.customer_phone);

    try {
      const response = await fetch(`${this.apiUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify(orderData)
      });

      const result = await response.json();

      if (response.ok) {
        return {
          success: true,
          order: result,
          message: `Order #${result.order_id} created! WhatsApp sent to ${orderData.customer_phone}`
        };
      } else {
        return {
          success: false,
          error: result.error || 'Order creation failed'
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Network error'
      };
    }
  }
}

// Usage
const orderManager = new OrderManager('http://localhost:3000', localStorage.getItem('token'));

const newOrder = {
  customer_name: "Jane Smith",
  customer_phone: "9876543210",  // Will be formatted to +919876543210
  customer_location: "456 Oak Avenue",
  items: [
    { sweet_id: 1, quantity: 3 },
    { sweet_id: 2, quantity: 1 }
  ]
};

orderManager.createOrder(newOrder)
  .then(result => {
    if (result.success) {
      console.log('✅', result.message);
      // Update UI, show success message, etc.
    } else {
      console.error('❌', result.error);
      // Show error to user
    }
  });

// ============================================
// Example 6: WhatsApp Message Preview
// ============================================

/**
 * Previews what the WhatsApp message will look like
 * (This is a client-side preview - actual message format is handled by backend)
 */
function previewWhatsAppMessage(orderData) {
  const itemsList = orderData.items.map((item, index) => 
    `${index + 1}. ${item.name || 'Item'} - ${item.quantity} × ₹${item.unit_price || '0'}`
  ).join('\n');

  return `
*Sweetone Bulk Order*

Hello #${orderData.order_id || 'XXX'}.${orderData.customer_name.toLowerCase().replace(/\s+/g, '.')},

Your order has been taken by our agent ${orderData.agent_name || 'Agent'},

*Order Details*
${itemsList}

Delivery Date and Time: ${orderData.delivery_date || 'TBD'}

Total Value ₹${orderData.total_amount || '0.00'}

Make your day Sweeter!!
  `.trim();
}

// ============================================
// Example 7: Error Handling
// ============================================

async function createOrderWithErrorHandling(orderData) {
  try {
    // Validate phone number format
    if (!orderData.customer_phone || !orderData.customer_phone.startsWith('+')) {
      throw new Error('Phone number must be in international format (+919876543210)');
    }

    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(orderData)
    });

    const result = await response.json();

    if (!response.ok) {
      // Handle specific errors
      if (response.status === 400) {
        if (result.error.includes('Insufficient stock')) {
          throw new Error('Some items are out of stock. Please check availability.');
        }
        if (result.error.includes('not found')) {
          throw new Error('Invalid item selected. Please refresh and try again.');
        }
      }
      throw new Error(result.error || 'Order creation failed');
    }

    // Success
    return {
      success: true,
      order: result,
      whatsappSent: true  // WhatsApp is sent automatically if phone number is provided
    };

  } catch (error) {
    // Handle different error types
    if (error.message.includes('Phone number')) {
      // Show phone number format help
      alert(`Please enter phone number in format: +[country code][number]\nExample: +919876543210`);
    } else if (error.message.includes('stock')) {
      // Show stock availability message
      alert('Some items are out of stock. Please adjust quantities.');
    } else {
      // Generic error
      alert(`Error: ${error.message}`);
    }

    return {
      success: false,
      error: error.message
    };
  }
}

// Export for use in other files
export {
  createOrderWithWhatsApp,
  formatPhoneNumber,
  validateOrder,
  OrderManager,
  previewWhatsAppMessage
};

