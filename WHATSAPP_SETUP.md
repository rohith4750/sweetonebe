# WhatsApp Integration Setup Guide

## ✅ Free WhatsApp Integration (whatsapp-web.js)

Your application already has **FREE WhatsApp integration** built-in! It automatically sends order confirmation messages to customers when orders are created.

### How It Works

When you create an order with a `customer_phone` number, the system automatically:
1. Formats a nice order confirmation message with all order details
2. Sends it via WhatsApp to the customer
3. Works completely **FREE** - no API keys or paid services needed!

---

## 🚀 Quick Setup (3 Steps)

### Step 1: Add to your `.env` file

Add these lines to your `.env` file:

```env
WHATSAPP_ENABLED=true
WHATSAPP_PROVIDER=whatsapp-web
```

### Step 2: Start your server

```bash
npm run dev
```

### Step 3: Scan QR Code (First Time Only)

When you create your **first order** with a phone number, you'll see a QR code in your terminal:

```
📱 WhatsApp QR Code - Scan this with your phone:

[QR CODE WILL APPEAR HERE]

💡 Scan the QR code above with WhatsApp on your phone
   Go to: WhatsApp > Settings > Linked Devices > Link a Device
```

**To scan:**
1. Open WhatsApp on your phone
2. Go to **Settings** → **Linked Devices** → **Link a Device**
3. Scan the QR code shown in your terminal
4. Done! ✅

**Note:** After the first scan, you won't need to scan again. The session is saved automatically.

---

## 📱 How to Use

### Creating an Order with WhatsApp Notification

When creating an order, just include the `customer_phone` field:

```json
POST /api/orders
{
  "branch_id": 1,
  "customer_name": "John Doe",
  "customer_phone": "+919876543210",  // ← Include phone number here
  "customer_location": "123 Main St",
  "status": "pending",
  "items": [
    {
      "sweet_id": 1,
      "quantity": 2
    }
  ]
}
```

**What happens:**
- ✅ Order is created
- ✅ WhatsApp message is automatically sent to the customer
- ✅ Message includes order ID, items, total amount, branch details

### Phone Number Format

Use international format with country code:
- ✅ **Correct:** `+919876543210` (India)
- ✅ **Correct:** `+1234567890` (US)
- ✅ **Correct:** `+442071234567` (UK)
- ❌ **Wrong:** `9876543210` (missing country code)
- ❌ **Wrong:** `919876543210` (missing + sign)

---

## 📋 What's Included in the WhatsApp Message

The automatic message includes:
- 🍰 Order confirmation header
- 👋 Personalized greeting with customer name
- 📦 Order ID
- 🏪 Branch name
- 📅 Order date and time
- 📝 Complete list of items with quantities and prices
- 💰 Total amount
- ✅ Order status

**Example message:**
```
🍰 *Order Confirmation*

Hello John Doe! 👋

Thank you for your order!

*Order Details:*
Order ID: #123
Branch: Main Branch
Date: January 15, 2024, 10:30 AM
Status: pending

*Items:*
1. Gulab Jamun - 2 × ₹50 = ₹100
2. Kaju Katli - 1 × ₹200 = ₹200

*Total Amount: ₹300*

We appreciate your business! 🙏
For any queries, please contact us.

_Sweetone Management System_
```

---

## 🔧 Troubleshooting

### QR Code Not Appearing?

- Make sure `WHATSAPP_ENABLED=true` in your `.env`
- Make sure `WHATSAPP_PROVIDER=whatsapp-web` in your `.env`
- Create an order with a `customer_phone` number - the QR code appears on first message send

### WhatsApp Not Sending Messages?

1. **Check if WhatsApp is ready:**
   - Look for `✅ WhatsApp Web client is ready!` in your console
   - If you see `⚠️ WhatsApp disconnected`, restart the server

2. **Check phone number format:**
   - Must include country code: `+919876543210`
   - Must start with `+` sign

3. **Check if session is saved:**
   - After first scan, a `whatsapp-session/` folder is created
   - If deleted, you'll need to scan QR code again

4. **Check your phone:**
   - Your phone must have internet connection
   - WhatsApp must be installed and active on your phone

### Session Expired?

If you see "disconnected" errors:
1. Delete the `whatsapp-session/` folder
2. Restart your server
3. Create a new order - QR code will appear again
4. Scan the new QR code

---

## 🆚 Free vs Paid Options

### ✅ Free Option (whatsapp-web.js) - **RECOMMENDED**

- **Cost:** FREE
- **Setup:** Just scan QR code
- **API Keys:** Not needed
- **Limitations:** 
  - Requires your phone to be connected to internet
  - Uses WhatsApp Web (same as desktop app)

### 💰 Paid Option (Twilio)

If you need a paid service later:

```env
WHATSAPP_ENABLED=true
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

---

## 📝 Notes

- WhatsApp messages are sent **asynchronously** - if WhatsApp fails, the order is still created
- Messages are only sent if `customer_phone` is provided
- The QR code scan is required only **once** - after that it works automatically
- Session is saved in `whatsapp-session/` folder (already in `.gitignore`)

---

## ✅ You're All Set!

Your WhatsApp integration is ready to use! Just:
1. Add the environment variables
2. Start your server
3. Create orders with phone numbers
4. Customers will receive WhatsApp notifications automatically! 🎉

