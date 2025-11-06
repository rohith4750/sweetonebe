# Delivery Notification Setup Guide

## 📱 Overview

When a **transport admin** delivers stock to a branch, WhatsApp notifications are automatically sent to:
- **Branch Admin** (of the receiving branch)
- **Kitchen Admin** (all kitchen admins)
- **Super Admin** (all super admins)

## 🚀 Setup Steps

### Step 1: Add Phone Column to Users Table

Run the migration to add phone field to Users table:

```bash
npm run db:migrate-users-phone
# OR
tsx src/database/migrate-users-phone.ts
```

This adds a `phone` column to the Users table to store phone numbers for notifications.

### Step 2: Add Phone Numbers to Admin Users

Update your admin users with their phone numbers. You can do this via:

**Option A: Direct SQL Update**
```sql
-- Update Super Admin
UPDATE Users SET phone = '+919876543210' WHERE role = 'super_admin' AND email = 'superadmin@test.com';

-- Update Kitchen Admin
UPDATE Users SET phone = '+919876543211' WHERE role = 'kitchen_admin' AND email = 'kitchen@test.com';

-- Update Branch Admin
UPDATE Users SET phone = '+919876543212' WHERE role = 'branch_admin' AND email = 'branchadmin@test.com';
```

**Option B: Via API (if you have user update endpoint)**
```javascript
PUT /api/users/:id
{
  "phone": "+919876543210"
}
```

**Option C: Add to Seed File**
Update `src/database/seed.ts` to include phone numbers when creating users.

### Step 3: Configure WhatsApp

Make sure WhatsApp is enabled in your `.env`:

```env
WHATSAPP_ENABLED=true
WHATSAPP_PROVIDER=whatsapp-web
```

### Step 4: Test It!

1. Create a distribution request
2. As transport admin, approve the distribution (this marks it as delivered)
3. Check WhatsApp - admins should receive notifications!

---

## 📋 How It Works

### When Transport Admin Approves Delivery

1. **Stock is moved** from main warehouse to branch inventory
2. **System finds all admins** who need notifications:
   - All `super_admin` users
   - All `kitchen_admin` users
   - All `branch_admin` users for the receiving branch
3. **WhatsApp messages are sent** to all admins with phone numbers
4. **Notifications are non-blocking** - delivery still succeeds even if WhatsApp fails

### Message Format

The WhatsApp message includes:
- ✅ Distribution ID
- ✅ Branch name
- ✅ Product name
- ✅ Quantity delivered
- ✅ Unit price
- ✅ Total stock value
- ✅ Delivery time
- ✅ Delivered by (transport admin name)

**Example Message:**
```
🚚 *Stock Delivery Confirmed*

Delivery completed successfully!

*Delivery Details:*
Distribution ID: #123
Branch: Main Branch
Delivered By: Transport Admin
Delivery Time: 4/15/2025 at 1430

*Stock Details:*
Product: Gulab Jamun
Quantity: 50 units
Unit Price: ₹50.00
Total Stock Value: ₹2500.00

✅ Stock has been added to branch inventory.
Branch can now use this stock for orders.

_Sweetone Management System_
```

---

## 🔧 Troubleshooting

### Not Receiving Notifications?

1. **Check phone numbers are added:**
   ```sql
   SELECT name, role, phone FROM Users WHERE role IN ('super_admin', 'kitchen_admin', 'branch_admin');
   ```

2. **Check WhatsApp is enabled:**
   - Verify `.env` has `WHATSAPP_ENABLED=true`
   - Restart server after changing `.env`

3. **Check server logs:**
   - Look for: `✅ Delivery notification sent to [Admin Name]`
   - Or: `ℹ️ Skipping notification to [Admin Name] - no phone number`

4. **Verify WhatsApp Web is connected:**
   - Check for `✅ WhatsApp Web client is ready!` in logs
   - If not, scan QR code

### Phone Number Format

Phone numbers should be in international format:
- ✅ `+919876543210` (India)
- ✅ `9876543210` (will auto-convert to +919876543210)
- ❌ `987654321` (too short)

---

## 📊 Database Schema

After migration, Users table will have:
```sql
ALTER TABLE Users ADD COLUMN phone VARCHAR(50);
```

This allows storing phone numbers for WhatsApp notifications.

---

## ✅ Checklist

- [ ] Migration run: `npm run db:migrate-users-phone`
- [ ] Phone numbers added to admin users
- [ ] WhatsApp enabled in `.env`
- [ ] WhatsApp Web connected (QR code scanned)
- [ ] Test delivery notification sent

---

## 🎯 Usage

### For Transport Admin:

1. Deliver stock to branch
2. In the app, approve the distribution
3. System automatically:
   - Updates branch stock
   - Sends WhatsApp notifications to all admins
   - Logs delivery confirmation

### For Admins:

You'll receive WhatsApp notifications when:
- Stock is delivered to your branch (if you're branch_admin)
- Any stock is delivered (if you're kitchen_admin or super_admin)

---

## 💡 Tips

1. **Add phone numbers when creating users** - Update your seed file or user creation process
2. **Test with your own number first** - Make sure notifications work before adding all admins
3. **Notifications are async** - Delivery approval doesn't wait for WhatsApp to send
4. **Multiple admins** - All matching admins get notified simultaneously

---

## 📞 Support

If notifications aren't working:
1. Check server logs for detailed error messages
2. Verify phone numbers are in correct format
3. Ensure WhatsApp Web is connected
4. Test with a simple order notification first

The system will log exactly what's happening, making it easy to debug! 🔍

