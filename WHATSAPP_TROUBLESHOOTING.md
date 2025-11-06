# WhatsApp Troubleshooting Guide

## 🔍 Why You're Not Getting Messages

### Issue: Phone number format errors

**Problem:** Phone numbers like `7093592228` are missing the country code.

**Solution:** The backend now automatically adds `+91` (India) if missing. But you should still send correct format.

### ✅ Fixed Issues

1. **Automatic Phone Formatting** - Numbers like `7093592228` will be converted to `+917093592228`
2. **Better Error Messages** - More detailed logging to see what's happening
3. **Connection Status** - Checks if WhatsApp Web is ready before sending

---

## 📋 Step-by-Step Troubleshooting

### Step 1: Check Environment Variables

Make sure your `.env` file has:

```env
WHATSAPP_ENABLED=true
WHATSAPP_PROVIDER=whatsapp-web
```

### Step 2: Check Server Logs

When you create an order, you should see:

```
📱 Formatting phone: 7093592228 → +917093592228
📱 Attempting to send WhatsApp message to: +917093592228
📱 Sending to WhatsApp number: 917093592228@c.us
✅ WhatsApp message sent successfully!
```

**If you see errors**, check the error messages below.

### Step 3: Verify WhatsApp Web is Connected

**First time setup:**
1. Start your server: `npm run dev`
2. Create an order with a phone number
3. Look for QR code in terminal
4. Scan with WhatsApp: Settings > Linked Devices > Link a Device

**After first scan:**
- Session is saved in `whatsapp-session/` folder
- No need to scan again (unless you delete the folder)

### Step 4: Check Phone Number Format

**✅ Acceptable formats:**
- `7093592228` → Auto-converts to `+917093592228`
- `+917093592228` → Works as-is
- `917093592228` → Auto-converts to `+917093592228`

**❌ Invalid formats:**
- `709359222` (too short, less than 10 digits)
- `+17093592228` (wrong country code)

### Step 5: Verify WhatsApp Web Status

Check if WhatsApp Web is ready:

**Look for these messages in console:**
- `✅ WhatsApp Web client is ready!` - Ready to send
- `📱 WhatsApp QR Code - Scan this with your phone` - Need to scan QR code
- `⚠️ WhatsApp disconnected` - Session expired, need to rescan

---

## 🐛 Common Errors and Solutions

### Error 1: "Invalid phone number format"

**Cause:** Phone number doesn't match expected format

**Solution:**
- Ensure phone has at least 10 digits
- If Indian number, just send 10 digits (e.g., `7093592228`)
- Backend will auto-add `+91`

### Error 2: "WhatsApp Web is not ready"

**Cause:** WhatsApp Web session not connected

**Solution:**
1. Restart server: `npm run dev`
2. Look for QR code in terminal
3. Scan QR code with WhatsApp
4. Wait for `✅ WhatsApp Web client is ready!`
5. Try creating order again

### Error 3: "Phone number not found" or "Invalid number"

**Cause:** Phone number not registered on WhatsApp

**Solution:**
- Make sure the phone number is registered on WhatsApp
- Try sending a test message manually to verify the number works
- Check if the number is correct

### Error 4: "Connection timeout" or "ECONNREFUSED"

**Cause:** Internet connection or WhatsApp Web disconnected

**Solution:**
1. Check your internet connection
2. Make sure your phone has WhatsApp open
3. Make sure phone has internet connection
4. Restart server and rescan QR code if needed

### Error 5: No error, but no message received

**Possible causes:**
1. Phone number is wrong
2. WhatsApp Web session expired
3. Message sent but phone not receiving (check spam/blocked)

**Solution:**
1. Check server logs for `✅ WhatsApp message sent successfully!`
2. Verify phone number format in logs
3. Check if you're blocked on WhatsApp
4. Try sending manually to verify number

---

## 🧪 Testing Your Setup

### Test 1: Check Phone Number Formatting

Create an order with phone number `7093592228` and check logs:

```
📱 Formatting phone: 7093592228 → +917093592228
```

If you see this, formatting is working!

### Test 2: Check WhatsApp Connection

Look for these in console when server starts:

```
📱 WhatsApp is enabled - initializing WhatsApp Web client...
✅ WhatsApp Web client is ready!
```

If you see QR code instead, scan it first.

### Test 3: Send Test Message

Create a test order with your own phone number:

```javascript
{
  "customer_name": "Test User",
  "customer_phone": "+917093592228",  // Your phone number
  "items": [
    { "sweet_id": 1, "quantity": 1 }
  ]
}
```

Check your WhatsApp - you should receive the message!

---

## 📱 Phone Number Format Guide

### Indian Numbers (Recommended Format)

**Send from frontend:**
```javascript
"7093592228"        // ✅ Auto-converts to +917093592228
"+917093592228"     // ✅ Works as-is
"917093592228"      // ✅ Auto-converts to +917093592228
```

**Backend automatically:**
- Adds `+91` if missing
- Removes leading `0` if present
- Validates 10-digit format

### International Numbers

**Send from frontend:**
```javascript
"+1234567890"       // ✅ USA
"+442071234567"     // ✅ UK
```

**Always include country code with + sign for international numbers**

---

## 🔧 Quick Fixes

### Fix 1: Rescan QR Code

If WhatsApp disconnected:

1. Delete `whatsapp-session/` folder
2. Restart server: `npm run dev`
3. Create an order - QR code will appear
4. Scan QR code with WhatsApp
5. Try again

### Fix 2: Restart WhatsApp Connection

```bash
# Stop server (Ctrl+C)
# Delete session
rm -rf whatsapp-session/
# Restart server
npm run dev
```

### Fix 3: Check Environment

```bash
# Check if WhatsApp is enabled
echo $WHATSAPP_ENABLED  # Should be "true"
echo $WHATSAPP_PROVIDER # Should be "whatsapp-web"
```

Or check your `.env` file:
```env
WHATSAPP_ENABLED=true
WHATSAPP_PROVIDER=whatsapp-web
```

---

## 📊 Debug Logging

The backend now logs detailed information:

### Successful Send:
```
📱 Formatting phone: 7093592228 → +917093592228
📱 Attempting to send WhatsApp message to: +917093592228
📱 Sending to WhatsApp number: 917093592228@c.us
📝 Message preview: *Sweetone Bulk Order*...
✅ WhatsApp message sent successfully!
   To: +917093592228
   WhatsApp Number: 917093592228@c.us
   Message ID: [message-id]
```

### Failed Send:
```
❌ WhatsApp Web error: [error message]
💡 [helpful suggestion]
```

---

## ✅ Checklist

Before reporting issues, check:

- [ ] `WHATSAPP_ENABLED=true` in `.env`
- [ ] `WHATSAPP_PROVIDER=whatsapp-web` in `.env`
- [ ] Server restarted after changing `.env`
- [ ] QR code scanned (if first time)
- [ ] Phone number has at least 10 digits
- [ ] Phone number is registered on WhatsApp
- [ ] Your phone has internet connection
- [ ] WhatsApp is open on your phone
- [ ] Check server logs for detailed error messages

---

## 🆘 Still Not Working?

If messages still don't arrive:

1. **Check server logs** - Look for error messages
2. **Verify phone number** - Try your own number first
3. **Check WhatsApp Web** - Make sure it's connected
4. **Test manually** - Send a test message from WhatsApp Web manually
5. **Check spam** - Some messages might go to spam
6. **Verify number** - Make sure the number is correct and active

---

## 💡 Tips

1. **Always use your own number first** for testing
2. **Check server logs** - they show exactly what's happening
3. **Keep WhatsApp open** on your phone while testing
4. **Internet required** - Both server and phone need internet
5. **Session persists** - Once scanned, works until deleted

---

## 📞 Support

If you're still having issues:

1. Share the complete error message from server logs
2. Share the phone number format you're sending (without actual digits)
3. Check if WhatsApp Web shows as connected in your phone
4. Verify the `.env` file settings

The logs will tell you exactly what's wrong! 🔍

