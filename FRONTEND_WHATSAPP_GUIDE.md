# Frontend WhatsApp Integration Guide

## 📱 Overview

When creating an order, the system automatically sends a WhatsApp message to the customer if a phone number is provided. The message format matches the **Sweetone Bulk Order** template.

---

## 🚀 Quick Start

### Basic Order Creation (Required Fields)

```javascript
POST /api/orders
{
  "customer_name": "John Doe",
  "customer_phone": "+919876543210",  // ← Include phone to send WhatsApp
  "items": [
    {
      "sweet_id": 1,
      "quantity": 2
    }
  ]
}
```

**Result:** WhatsApp message will be sent automatically with order details.

---

## 📋 Complete Order Request Format

### Full Request Example

```javascript
const orderData = {
  // Required fields
  branch_id: 1,                    // Optional if user is branch_admin/user
  customer_name: "John Doe",
  customer_phone: "+919876543210", // Required for WhatsApp
  items: [
    {
      sweet_id: 1,
      quantity: 2
    }
  ],
  
  // Optional fields for WhatsApp customization
  packing_charges: 3,             // Optional: Packing charges (default: 0)
  advance_paid: 100,                // Optional: Advance payment (default: 0)
  delivery_date: "2025-04-11T01:02:00", // Optional: Delivery date (default: order creation date)
  
  // Other optional fields
  customer_location: "123 Main St",
  status: "pending"                // Default: "pending"
};
```

---

## 💬 WhatsApp Message Format

The WhatsApp message will be formatted as:

```
*Sweetone Bulk Order*

Hello #2695.john.doe,

Your order has been taken by our agent Rohith,

*Order Details*
Packing Charges 3/- (1 x ₹3.00)
Delivery Date and Time: 4/11/2025 at 0102

Advance Paid ₹100.00
Total Value ₹350.00
Balance ₹250.00

Make your day Sweeter!!
```

---

## 📊 Field Descriptions

### Required Fields

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `customer_name` | string | Customer name | `"John Doe"` |
| `customer_phone` | string | Phone number with country code (required for WhatsApp) | `"+919876543210"` |
| `items` | array | Array of order items | See below |

### Optional Fields for WhatsApp

| Field | Type | Description | Default | Example |
|-------|------|-------------|---------|---------|
| `packing_charges` | number | Packing charges amount | `0` | `3` |
| `advance_paid` | number | Advance payment amount | `0` | `100` |
| `delivery_date` | string (ISO 8601) | Delivery date and time | Order creation date | `"2025-04-11T01:02:00"` |

### Other Optional Fields

| Field | Type | Description | Default |
|-------|------|-------------|---------|
| `branch_id` | number | Branch ID (auto-set for branch_admin/user) | User's branch |
| `customer_location` | string | Customer delivery location | `null` |
| `status` | string | Order status | `"pending"` |

---

## 📦 Items Array Format

Each item in the `items` array should have:

```javascript
{
  sweet_id: 1,        // Required: Sweet product ID
  quantity: 2         // Required: Quantity (number or decimal)
}
```

**Note:** Prices are calculated automatically from the database - don't send prices from frontend.

---

## 🔢 WhatsApp Message Calculations

### Automatic Calculations

The backend automatically calculates:

1. **Total Value** = `order_total_amount + packing_charges`
2. **Balance** = `total_value - advance_paid`

### Example

```javascript
// Order total from items: ₹297.00
// Packing charges: ₹3.00
// Advance paid: ₹100.00

// Calculations:
// Total Value = ₹297.00 + ₹3.00 = ₹300.00
// Balance = ₹300.00 - ₹100.00 = ₹200.00
```

---

## 📱 Phone Number Format

**IMPORTANT:** Phone numbers must be in international format with country code.

### ✅ Correct Formats

```javascript
"+919876543210"      // India
"+1234567890"        // USA
"+442071234567"      // UK
```

### ❌ Incorrect Formats

```javascript
"9876543210"         // Missing country code
"919876543210"       // Missing + sign
"98 7654 3210"       // Spaces (will be removed, but include +)
```

---

## 🎯 Frontend Implementation Examples

### Example 1: Basic Order (No Optional Fields)

```javascript
async function createBasicOrder() {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      customer_name: "John Doe",
      customer_phone: "+919876543210",
      items: [
        { sweet_id: 1, quantity: 2 },
        { sweet_id: 3, quantity: 1 }
      ]
    })
  });
  
  const order = await response.json();
  // WhatsApp message sent automatically
}
```

### Example 2: Order with Packing Charges

```javascript
async function createOrderWithPacking() {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      customer_name: "Jane Smith",
      customer_phone: "+919876543211",
      packing_charges: 5,  // Packing charges
      items: [
        { sweet_id: 1, quantity: 3 }
      ]
    })
  });
  
  const order = await response.json();
}
```

### Example 3: Order with Advance Payment

```javascript
async function createOrderWithAdvance() {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      customer_name: "Bob Johnson",
      customer_phone: "+919876543212",
      packing_charges: 3,
      advance_paid: 200,  // Customer paid ₹200 in advance
      items: [
        { sweet_id: 2, quantity: 5 }
      ]
    })
  });
  
  const order = await response.json();
}
```

### Example 4: Complete Order with All Fields

```javascript
async function createCompleteOrder() {
  const deliveryDate = new Date('2025-04-15T14:30:00');
  
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      branch_id: 1,
      customer_name: "Alice Brown",
      customer_phone: "+919876543213",
      customer_location: "123 Main Street, City",
      packing_charges: 5,
      advance_paid: 150,
      delivery_date: deliveryDate.toISOString(),  // "2025-04-15T14:30:00.000Z"
      status: "pending",
      items: [
        { sweet_id: 1, quantity: 2 },
        { sweet_id: 3, quantity: 1 },
        { sweet_id: 5, quantity: 3 }
      ]
    })
  });
  
  const order = await response.json();
}
```

### Example 5: React Component

```jsx
import React, { useState } from 'react';

function CreateOrderForm() {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    packing_charges: 0,
    advance_paid: 0,
    delivery_date: '',
    items: []
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          // Ensure phone has + sign
          customer_phone: formData.customer_phone.startsWith('+') 
            ? formData.customer_phone 
            : `+${formData.customer_phone}`,
          // Convert packing_charges and advance_paid to numbers
          packing_charges: parseFloat(formData.packing_charges) || 0,
          advance_paid: parseFloat(formData.advance_paid) || 0,
        })
      });
      
      const order = await response.json();
      
      if (response.ok) {
        alert('Order created! WhatsApp message sent to customer.');
      }
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Customer Name"
        value={formData.customer_name}
        onChange={(e) => setFormData({...formData, customer_name: e.target.value})}
        required
      />
      
      <input
        type="tel"
        placeholder="Phone (+919876543210)"
        value={formData.customer_phone}
        onChange={(e) => setFormData({...formData, customer_phone: e.target.value})}
        required
      />
      
      <input
        type="number"
        placeholder="Packing Charges"
        value={formData.packing_charges}
        onChange={(e) => setFormData({...formData, packing_charges: e.target.value})}
      />
      
      <input
        type="number"
        placeholder="Advance Paid"
        value={formData.advance_paid}
        onChange={(e) => setFormData({...formData, advance_paid: e.target.value})}
      />
      
      <input
        type="datetime-local"
        placeholder="Delivery Date"
        value={formData.delivery_date}
        onChange={(e) => setFormData({...formData, delivery_date: e.target.value})}
      />
      
      <button type="submit">Create Order & Send WhatsApp</button>
    </form>
  );
}
```

---

## ✅ Validation Checklist

Before sending the order request, validate:

- [ ] `customer_name` is not empty
- [ ] `customer_phone` starts with `+` and includes country code
- [ ] `customer_phone` has at least 10 digits after country code
- [ ] `items` array is not empty
- [ ] Each item has `sweet_id` and `quantity`
- [ ] `packing_charges` is a number (if provided)
- [ ] `advance_paid` is a number (if provided)
- [ ] `delivery_date` is in ISO 8601 format (if provided)

---

## 🔍 Response Handling

### Success Response (201 Created)

```javascript
{
  "order_id": 2695,
  "customer_name": "John Doe",
  "customer_phone": "+919876543210",
  "total_amount": 297.00,
  "status": "pending",
  "created_at": "2025-04-11T01:02:00.000Z",
  "Branches": {
    "branch_id": 1,
    "name": "Main Branch"
  },
  "Users": {
    "user_id": 5,
    "name": "Rohith",
    "email": "rohith@example.com"
  },
  "OrderItems": [
    {
      "item_id": 1,
      "sweet_id": 1,
      "quantity": 2,
      "unit_price": 50.00,
      "total": 100.00,
      "FinishedGoods": {
        "sweet_id": 1,
        "name": "Gulab Jamun"
      }
    }
  ]
}
```

**Note:** The WhatsApp message is sent automatically in the background. If WhatsApp fails, the order is still created successfully.

---

## ⚠️ Error Handling

### Phone Number Format Error

If phone number format is invalid, WhatsApp won't send but order still creates:

```javascript
// Check response for WhatsApp status
if (order.whatsapp_sent === false) {
  console.warn('Order created but WhatsApp not sent - check phone number format');
}
```

### Common Errors

| Error | Solution |
|-------|----------|
| `Invalid phone number format` | Ensure phone starts with `+` and includes country code |
| `Insufficient stock` | Check item availability before creating order |
| `Sweet with ID X not found` | Verify sweet_id exists |

---

## 📝 Best Practices

### 1. Phone Number Formatting

```javascript
// Helper function to format phone number
function formatPhoneNumber(phone) {
  // Remove all non-digit characters except +
  phone = phone.replace(/[^\d+]/g, '');
  
  // Ensure it starts with +
  if (!phone.startsWith('+')) {
    phone = '+' + phone;
  }
  
  return phone;
}

// Usage
const formattedPhone = formatPhoneNumber('919876543210'); // Returns: "+919876543210"
```

### 2. Date Formatting

```javascript
// Helper function to format delivery date
function formatDeliveryDate(date) {
  // If date is a string, convert to Date object
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  // Return ISO string
  return dateObj.toISOString();
}

// Usage
const deliveryDate = formatDeliveryDate('2025-04-15 14:30'); // Returns ISO string
```

### 3. Number Validation

```javascript
// Helper function to validate and convert to number
function toNumber(value, defaultValue = 0) {
  const num = parseFloat(value);
  return isNaN(num) ? defaultValue : num;
}

// Usage
const packingCharges = toNumber(formData.packing_charges, 0);
const advancePaid = toNumber(formData.advance_paid, 0);
```

---

## 🎨 UI/UX Recommendations

### Form Fields Layout

```
┌─────────────────────────────────────┐
│ Customer Information                 │
├─────────────────────────────────────┤
│ Name: [_____________]               │
│ Phone: [+___________]  📱            │
│ Location: [_____________]            │
├─────────────────────────────────────┤
│ Order Details                       │
├─────────────────────────────────────┤
│ [Item Selection UI]                 │
├─────────────────────────────────────┤
│ Packing Charges: [₹___]             │
│ Advance Paid: [₹___]                │
│ Delivery Date: [📅 ____]            │
├─────────────────────────────────────┤
│ [Send WhatsApp] [Create Order]     │
└─────────────────────────────────────┘
```

### Visual Indicators

- ✅ Show phone number format hint: `+[country code][number]`
- ✅ Display calculated total value and balance
- ✅ Show WhatsApp icon next to phone field
- ✅ Indicate when WhatsApp will be sent automatically

---

## 📞 Support

If you encounter issues with WhatsApp integration:

1. Check that `WHATSAPP_ENABLED=true` in backend `.env`
2. Verify phone number format is correct
3. Check backend logs for WhatsApp errors
4. Ensure WhatsApp Web is connected (first-time setup requires QR scan)

---

## ✅ Summary

- ✅ Include `customer_phone` to send WhatsApp automatically
- ✅ Use international format: `+919876543210`
- ✅ Optional fields: `packing_charges`, `advance_paid`, `delivery_date`
- ✅ WhatsApp message format matches Sweetone Bulk Order template
- ✅ Order is created even if WhatsApp fails
- ✅ Message includes agent name, order details, and financial summary

**The backend handles everything automatically - just send the order data!** 🎉

