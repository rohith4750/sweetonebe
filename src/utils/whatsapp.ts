/**
 * WhatsApp Messaging Utility
 * Supports sending WhatsApp messages via:
 * 1. whatsapp-web.js (FREE - uses WhatsApp Web, no API keys needed)
 * 2. Twilio (Paid service - requires API keys)
 * 
 * To use whatsapp-web.js (FREE):
 * 1. Set WHATSAPP_PROVIDER=whatsapp-web in .env
 * 2. Set WHATSAPP_ENABLED=true
 * 3. On first run, scan QR code with your phone
 * 4. After that, it will work automatically
 * 
 * To use Twilio (Paid):
 * 1. Set up a Twilio account
 * 2. Get your Account SID, Auth Token, and WhatsApp sender number
 * 3. Add to .env file:
 *    TWILIO_ACCOUNT_SID=your_account_sid
 *    TWILIO_AUTH_TOKEN=your_auth_token
 *    TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
 *    WHATSAPP_PROVIDER=twilio
 *    WHATSAPP_ENABLED=true
 */

import { Client, LocalAuth } from 'whatsapp-web.js';
import * as qrcode from 'qrcode-terminal';

interface WhatsAppMessageOptions {
  to: string; // Phone number in international format (e.g., +1234567890)
  message: string;
  orderId?: number;
  orderDetails?: any;
}

// Global WhatsApp client instance for whatsapp-web.js
let whatsappClient: Client | null = null;
let isInitializing = false;

/**
 * Initialize WhatsApp Web client (whatsapp-web.js)
 * This is FREE and doesn't require any API keys
 */
async function initializeWhatsAppWeb(): Promise<Client> {
  // Check if client exists and is ready
  if (whatsappClient && whatsappClient.info) {
    return whatsappClient;
  }

  if (isInitializing) {
    // Wait for initialization to complete
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (whatsappClient && whatsappClient.info) {
          clearInterval(checkInterval);
          resolve(whatsappClient);
        }
      }, 500);
    });
  }

  isInitializing = true;

  return new Promise((resolve, reject) => {
    try {
      whatsappClient = new Client({
        authStrategy: new LocalAuth({
          dataPath: './whatsapp-session',
        }),
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      });

      whatsappClient.on('qr', (qr) => {
        console.log('\n📱 WhatsApp QR Code - Scan this with your phone:\n');
        qrcode.generate(qr, { small: true });
        console.log('\n💡 Scan the QR code above with WhatsApp on your phone\n');
        console.log('   Go to: WhatsApp > Settings > Linked Devices > Link a Device\n');
      });

      whatsappClient.on('ready', () => {
        console.log('✅ WhatsApp Web client is ready!');
        isInitializing = false;
        resolve(whatsappClient!);
      });

      whatsappClient.on('authenticated', () => {
        console.log('✅ WhatsApp authenticated successfully');
      });

      whatsappClient.on('auth_failure', (msg) => {
        console.error('❌ WhatsApp authentication failed:', msg);
        isInitializing = false;
        reject(new Error('WhatsApp authentication failed'));
      });

      whatsappClient.on('disconnected', (reason) => {
        console.log('⚠️ WhatsApp disconnected:', reason);
        whatsappClient = null;
        isInitializing = false;
      });

      whatsappClient.initialize().catch((error) => {
        console.error('❌ Error initializing WhatsApp client:', error);
        isInitializing = false;
        reject(error);
      });
    } catch (error) {
      isInitializing = false;
      reject(error);
    }
  });
}

/**
 * Format and normalize phone number
 * Automatically adds country code if missing (defaults to India +91)
 */
function formatPhoneNumber(phone: string): string | null {
  if (!phone) return null;
  
  // Remove all non-digit characters except +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  // If already has +, check if it's valid
  if (cleaned.startsWith('+')) {
    // Remove + and check length
    const digits = cleaned.substring(1);
    if (digits.length >= 10 && digits.length <= 15) {
      return cleaned;
    }
  }
  
  // If no + sign, assume Indian number and add +91
  // Remove leading 0 if present
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Check if it's a valid Indian number (10 digits)
  if (cleaned.length === 10 && /^[6-9]/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  
  // If it's 11-12 digits without +, might already have country code
  if (cleaned.length >= 11 && cleaned.length <= 12) {
    // Check if it starts with 91 (India country code)
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      return `+${cleaned}`;
    }
    // Otherwise assume it's missing country code, add +91
    if (cleaned.length === 11) {
      return `+91${cleaned.substring(1)}`; // Remove first digit if it's 0
    }
  }
  
  return null;
}

/**
 * Send WhatsApp message to customer
 */
export async function sendWhatsAppMessage(options: WhatsAppMessageOptions): Promise<boolean> {
  const whatsappEnabled = process.env.WHATSAPP_ENABLED === 'true';
  
  if (!whatsappEnabled) {
    console.log('📱 WhatsApp messaging is disabled. Enable it by setting WHATSAPP_ENABLED=true');
    return false;
  }

  let { to, message } = options;

  // Format and validate phone number
  const formattedPhone = formatPhoneNumber(to);
  if (!formattedPhone) {
    console.error(`❌ Invalid phone number format: ${to}`);
    console.error('   Expected format: +919876543210 or 9876543210 (will auto-add +91)');
    return false;
  }
  
  // Use formatted phone number
  to = formattedPhone;
  console.log(`📱 Formatting phone: ${options.to} → ${to}`);

  try {
    // Check which provider to use
    const provider = process.env.WHATSAPP_PROVIDER || 'whatsapp-web';

    if (provider === 'whatsapp-web') {
      return await sendViaWhatsAppWeb(to, message);
    } else if (provider === 'twilio') {
      return await sendViaTwilio(to, message);
    } else {
      console.error(`❌ WhatsApp provider "${provider}" not supported. Use "whatsapp-web" or "twilio"`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending WhatsApp message:', error);
    return false;
  }
}

/**
 * Send WhatsApp message via whatsapp-web.js (FREE)
 * This uses WhatsApp Web and doesn't require any API keys
 */
async function sendViaWhatsAppWeb(to: string, message: string): Promise<boolean> {
  try {
    console.log(`📱 Attempting to send WhatsApp message to: ${to}`);
    
    // Initialize client if needed
    const client = await initializeWhatsAppWeb();
    
    // Wait a bit for client to be fully ready
    if (!client.info) {
      console.log('⏳ Waiting for WhatsApp client to be ready...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // Format phone number for WhatsApp Web
    // whatsapp-web.js expects format: countryCode + number (e.g., 919876543210 for India)
    // Remove + sign and all formatting
    let phoneNumber = to.replace(/\s+/g, '').replace(/\+/g, '').replace(/-/g, '').replace(/\(/g, '').replace(/\)/g, '');
    
    // Ensure it's a valid number (at least 10 digits, typically 10-15 digits)
    if (!phoneNumber || phoneNumber.length < 10 || phoneNumber.length > 15) {
      console.error(`❌ Invalid phone number format: ${to} → ${phoneNumber}`);
      console.error('   Phone number must be 10-15 digits with country code.');
      return false;
    }

    const whatsappNumber = phoneNumber + '@c.us';
    console.log(`📱 Sending to WhatsApp number: ${whatsappNumber}`);
    console.log(`📝 Message preview: ${message.substring(0, 50)}...`);
    console.log(`🏢 Sending as: Sweetone (System Generated)`);

    // Send message - WhatsApp Web format: phoneNumber@c.us
    // Messages will appear with "Sweetone" branding in the message content
    const result = await client.sendMessage(whatsappNumber, message, {
      // Note: whatsapp-web.js doesn't support changing sender name directly
      // The sender name comes from the WhatsApp account name
      // To show as "Sweetone", the WhatsApp account profile name should be set to "Sweetone"
    });
    
    console.log(`✅ WhatsApp message sent successfully!`);
    console.log(`   To: ${to}`);
    console.log(`   WhatsApp Number: ${whatsappNumber}`);
    console.log(`   Message ID: ${result.id._serialized}`);
    return true;
  } catch (error: any) {
    console.error('❌ WhatsApp Web error:', error.message);
    console.error('   Full error:', error);
    
    // If client is not ready, provide helpful message
    if (error.message?.includes('not ready') || error.message?.includes('not authenticated') || error.message?.includes('Session')) {
      console.error('💡 WhatsApp Web is not ready. Please scan the QR code:');
      console.error('   1. Restart your server');
      console.error('   2. Look for QR code in terminal');
      console.error('   3. Scan with WhatsApp: Settings > Linked Devices > Link a Device');
    }
    
    // Handle invalid number format errors
    if (error.message?.includes('invalid') || error.message?.includes('number') || error.message?.includes('not found')) {
      console.error(`💡 Phone number might be invalid: ${to}`);
      console.error(`   Make sure the number is registered on WhatsApp`);
      console.error(`   Format should be: +[country code][number]`);
    }
    
    // Handle connection errors
    if (error.message?.includes('timeout') || error.message?.includes('ECONNREFUSED')) {
      console.error('💡 WhatsApp connection issue. Make sure:');
      console.error('   - Your internet is connected');
      console.error('   - WhatsApp Web session is active');
      console.error('   - Your phone has WhatsApp open and connected to internet');
    }
    
    return false;
  }
}

/**
 * Send WhatsApp message via Twilio
 */
async function sendViaTwilio(to: string, message: string): Promise<boolean> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

  if (!accountSid || !authToken) {
    console.error('❌ Twilio credentials not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN');
    return false;
  }

  try {
    // Dynamic import of twilio (install with: npm install twilio)
    const twilio = require('twilio');
    const client = twilio(accountSid, authToken);

    const formattedTo = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;
    const formattedFrom = fromNumber.startsWith('whatsapp:') ? fromNumber : `whatsapp:${fromNumber}`;

    const result = await client.messages.create({
      body: message,
      from: formattedFrom,
      to: formattedTo,
    });

    console.log(`✅ WhatsApp message sent successfully. SID: ${result.sid}`);
    return true;
  } catch (error: any) {
    console.error('❌ Twilio error:', error.message);
    return false;
  }
}

/**
 * Format order confirmation message for WhatsApp
 * Matches the Sweetone Bulk Order format
 */
export function formatOrderConfirmationMessage(order: any, options?: {
  packing_charges?: number;
  advance_paid?: number;
  delivery_date?: Date;
}): string {
  const { order_id, customer_name, total_amount, Branches, OrderItems, created_at, Users } = order;
  
  const agentName = Users?.name || 'Agent';
  const packingCharges = options?.packing_charges ?? 0;
  const advancePaid = options?.advance_paid ?? 0;
  const deliveryDate = options?.delivery_date || new Date(created_at);
  
  // Format delivery date and time: "4/11/2025 at 01:02"
  // Format: M/D/YYYY at HHMM (24-hour format)
  const month = deliveryDate.getMonth() + 1;
  const day = deliveryDate.getDate();
  const year = deliveryDate.getFullYear();
  const hours = String(deliveryDate.getHours()).padStart(2, '0');
  const minutes = String(deliveryDate.getMinutes()).padStart(2, '0');
  
  const deliveryDateStr = `${month}/${day}/${year} at ${hours}${minutes}`;
  
  // Calculate balance
  const totalValue = parseFloat(total_amount) + packingCharges;
  const balance = totalValue - advancePaid;
  
  // Format customer name - use lowercase and replace spaces with dots
  const formattedCustomerName = customer_name.toLowerCase().replace(/\s+/g, '.');

  let message = `*🍰 SWEETONE* 🍰\n`;
  message += `*Bulk Order Confirmation*\n\n`;
  message += `Hello #${order_id}.${formattedCustomerName},\n\n`;
  message += `Your order has been taken by our agent ${agentName},\n\n`;
  message += `*Order Details*\n`;
  
  // Packing Charges line
  if (packingCharges > 0) {
    message += `Packing Charges ${packingCharges}/- (1 x ₹${packingCharges.toFixed(2)})\n`;
  }
  
  // Delivery Date and Time
  message += `Delivery Date and Time: ${deliveryDateStr}\n\n`;
  
  // Financial Summary
  if (advancePaid !== 0) {
    message += `Advance Paid ₹${advancePaid.toFixed(2)}\n`;
  }
  message += `Total Value ₹${totalValue.toFixed(2)}\n`;
  
  if (balance !== 0) {
    message += `Balance ₹${balance.toFixed(2)}\n`;
  }
  
  message += `\nMake your day Sweeter!!\n\n`;
  message += `_This is an automated message from Sweetone Management System_`;

  return message;
}

/**
 * Format order update message for WhatsApp
 */
export function formatOrderUpdateMessage(order: any, oldStatus?: string): string {
  const { order_id, customer_name, status, Branches } = order;
  const branchName = Branches?.name || 'Branch';

  let message = `*🍰 SWEETONE* 🍰\n`;
  message += `*Order Status Update*\n\n`;
  message += `Hello ${customer_name}! 👋\n\n`;
  message += `Your order #${order_id} status has been updated.\n\n`;
  
  if (oldStatus) {
    message += `Previous Status: ${oldStatus}\n`;
  }
  message += `Current Status: *${status.toUpperCase()}*\n\n`;
  
  if (status === 'completed') {
    message += `✅ Your order is ready for pickup/delivery!\n`;
    message += `Branch: ${branchName}\n`;
  } else if (status === 'processing') {
    message += `⏳ Your order is being prepared.\n`;
  } else if (status === 'cancelled') {
    message += `❌ Your order has been cancelled.\n`;
  }
  
  message += `\nThank you for choosing Sweetone!\n\n`;
  message += `_This is an automated message from Sweetone Management System_`;

  return message;
}

/**
 * Format delivery notification message for admins
 * Sent when transport admin delivers stock to branch
 */
export function formatDeliveryNotificationMessage(distribution: any): string {
  const { 
    distribution_id, 
    sweet_name, 
    branch_name, 
    quantity_sent, 
    approved_by_name,
    unit_price 
  } = distribution;

  // Calculate stock value
  const stockValue = parseFloat(quantity_sent) * parseFloat(unit_price || 0);
  
  // Format delivery date
  const deliveryDate = new Date();
  const month = deliveryDate.getMonth() + 1;
  const day = deliveryDate.getDate();
  const year = deliveryDate.getFullYear();
  const hours = String(deliveryDate.getHours()).padStart(2, '0');
  const minutes = String(deliveryDate.getMinutes()).padStart(2, '0');
  const dateStr = `${month}/${day}/${year} at ${hours}${minutes}`;

  let message = `*🍰 SWEETONE* 🍰\n`;
  message += `*Stock Delivery Confirmation*\n\n`;
  message += `Delivery completed successfully!\n\n`;
  message += `*Delivery Details:*\n`;
  message += `Distribution ID: #${distribution_id}\n`;
  message += `Branch: ${branch_name}\n`;
  message += `Delivered By: ${approved_by_name || 'Transport Admin'}\n`;
  message += `Delivery Time: ${dateStr}\n\n`;
  
  message += `*Stock Details:*\n`;
  message += `Product: ${sweet_name}\n`;
  message += `Quantity: ${quantity_sent} units\n`;
  if (unit_price) {
    message += `Unit Price: ₹${parseFloat(unit_price).toFixed(2)}\n`;
    message += `Total Stock Value: ₹${stockValue.toFixed(2)}\n`;
  }
  
  message += `\n✅ Stock has been added to branch inventory.\n`;
  message += `Branch can now use this stock for orders.\n\n`;
  message += `_This is an automated message from Sweetone Management System_`;

  return message;
}

