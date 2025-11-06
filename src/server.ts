import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { testConnection } from './config/database';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import branchRoutes from './routes/branches';
import rawMaterialRoutes from './routes/raw-materials';
import recipeRoutes from './routes/recipes';
import productionRoutes from './routes/production';
import finishedGoodsRoutes from './routes/finished-goods';
import distributionRoutes from './routes/distribution';
import branchStockRoutes from './routes/branch-stock';
import orderRoutes from './routes/orders';
import returnRoutes from './routes/returns';
import reportRoutes from './routes/reports';
import quickBillRoutes from './routes/quick-bill';
import priceCalculatorRoutes from './routes/price-calculator';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', async (req, res) => {
  const dbStatus = await testConnection();
  res.json({ 
    status: 'ok', 
    database: dbStatus ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString() 
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/raw-materials', rawMaterialRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/finished-goods', finishedGoodsRoutes);
app.use('/api/distribution', distributionRoutes);
app.use('/api/branch-stock', branchStockRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/quick-bill', quickBillRoutes);
app.use('/api/price-calculator', priceCalculatorRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  
  // Test database connection on startup
  const dbConnected = await testConnection();
  if (dbConnected) {
    console.log('✅ Database connection successful');
  } else {
    console.error('❌ Database connection failed');
  }

  // Initialize WhatsApp if enabled (optional - will also initialize on first message)
  if (process.env.WHATSAPP_ENABLED === 'true' && process.env.WHATSAPP_PROVIDER === 'whatsapp-web') {
    console.log('📱 WhatsApp is enabled - initializing WhatsApp Web client...');
    console.log('   If this is your first time, a QR code will appear below.');
    console.log('   Scan it with WhatsApp on your phone to link the device.\n');
    
    // Import and initialize WhatsApp (non-blocking)
    import('./utils/whatsapp').then(({ sendWhatsAppMessage }) => {
      // Try to initialize by sending a test message to trigger initialization
      // But we'll just let it initialize naturally when needed
      console.log('   WhatsApp will be ready when you create your first order with a phone number.\n');
    }).catch(() => {
      // Ignore errors during import
    });
  }
});

