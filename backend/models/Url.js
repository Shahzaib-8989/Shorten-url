const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now
  },
  ip: {
    type: String,
    required: false
  },
  userAgent: {
    type: String,
    required: false
  },
  referer: {
    type: String,
    required: false
  }
}, { _id: false });

const urlSchema = new mongoose.Schema({
  originalUrl: {
    type: String,
    required: [true, 'Original URL is required'],
    trim: true,
    validate: {
      validator: function(url) {
        // Basic URL validation
        try {
          new URL(url);
          return true;
        } catch {
          return false;
        }
      },
      message: 'Please provide a valid URL'
    }
  },
  shortCode: {
    type: String,
    required: [true, 'Short code is required'],
    unique: true,
    trim: true,
    minlength: [4, 'Short code must be at least 4 characters'],
    maxlength: [10, 'Short code cannot exceed 10 characters'],
    match: [/^[a-zA-Z0-9_-]+$/, 'Short code can only contain letters, numbers, hyphens, and underscores']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  title: {
    type: String,
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    default: ''
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  clicks: {
    type: Number,
    default: 0,
    min: 0
  },
  lastClicked: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  expiryDate: {
    type: Date,
    default: null,
    validate: {
      validator: function(date) {
        return !date || date > new Date();
      },
      message: 'Expiry date must be in the future'
    }
  },
  qrCode: {
    type: String, // Base64 encoded QR code
    default: null
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
  // Store recent clicks for analytics (limit to last 1000 for performance)
  recentClicks: {
    type: [clickSchema],
    default: [],
    validate: {
      validator: function(clicks) {
        return clicks.length <= 1000;
      },
      message: 'Cannot store more than 1000 recent clicks'
    }
  },
  // Aggregated daily statistics
  dailyStats: [{
    date: { type: Date, required: true },
    clicks: { type: Number, default: 0, min: 0 }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for better query performance
urlSchema.index({ userId: 1, createdAt: -1 });
urlSchema.index({ shortCode: 1 }, { unique: true });
urlSchema.index({ userId: 1, clicks: -1 });
urlSchema.index({ expiryDate: 1 }, { sparse: true });

// Virtual for the full short URL
urlSchema.virtual('shortUrl').get(function() {
  const baseUrl = process.env.BASE_URL || 'http://localhost:5001';
  return `${baseUrl}/${this.shortCode}`;
});

// Virtual for click rate (clicks per day since creation)
urlSchema.virtual('clickRate').get(function() {
  const daysSinceCreation = Math.max(1, Math.ceil((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24)));
  return Math.round((this.clicks / daysSinceCreation) * 100) / 100;
});

// Pre-save middleware to update URL count in User model
urlSchema.post('save', async function(doc) {
  if (this.isNew) {
    try {
      await mongoose.model('User').findByIdAndUpdate(
        doc.userId,
        { $inc: { urlCount: 1 } }
      );
    } catch (error) {
      console.error('Error updating user URL count:', error);
    }
  }
});

// Pre-remove middleware to update URL count in User model
urlSchema.pre('remove', async function() {
  try {
    await mongoose.model('User').findByIdAndUpdate(
      this.userId,
      { $inc: { urlCount: -1 } }
    );
  } catch (error) {
    console.error('Error updating user URL count on delete:', error);
  }
});

// Method to check if URL is expired
urlSchema.methods.isExpired = function() {
  return this.expiryDate && this.expiryDate < new Date();
};

// Method to increment click count with analytics
urlSchema.methods.incrementClicks = async function(clickData = {}) {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Increment total clicks
    this.clicks += 1;
    this.lastClicked = now;
    
    // Add to recent clicks (keep only last 1000)
    const newClick = {
      timestamp: now,
      ip: clickData.ip,
      userAgent: clickData.userAgent,
      referer: clickData.referer
    };
    
    this.recentClicks.push(newClick);
    if (this.recentClicks.length > 1000) {
      this.recentClicks = this.recentClicks.slice(-1000);
    }
    
    // Update daily stats
    const todayStats = this.dailyStats.find(stat => 
      stat.date.getTime() === today.getTime()
    );
    
    if (todayStats) {
      todayStats.clicks += 1;
    } else {
      this.dailyStats.push({ date: today, clicks: 1 });
      
      // Keep only last 365 days of stats
      if (this.dailyStats.length > 365) {
        this.dailyStats = this.dailyStats.slice(-365);
      }
    }
    
    // Update user's total clicks
    await mongoose.model('User').findByIdAndUpdate(
      this.userId,
      { $inc: { totalClicks: 1 } }
    );
    
    return await this.save();
  } catch (error) {
    console.error('Error incrementing clicks:', error);
    throw error;
  }
};

// Static method to generate unique short code
urlSchema.statics.generateShortCode = async function(length = 6) {
  const characters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const maxAttempts = 10;
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let shortCode = '';
    for (let i = 0; i < length; i++) {
      shortCode += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    
    // Check if short code already exists
    const existingUrl = await this.findOne({ shortCode });
    if (!existingUrl) {
      return shortCode;
    }
    
    // If collision, try with longer length
    length += 1;
  }
  
  throw new Error('Unable to generate unique short code');
};

// Static method to find active URLs by user
urlSchema.statics.findActiveByUser = function(userId, options = {}) {
  const query = { userId, isActive: true };
  
  // Add expiry filter
  query.$or = [
    { expiryDate: null },
    { expiryDate: { $gt: new Date() } }
  ];
  
  return this.find(query, null, options).sort({ createdAt: -1 });
};

module.exports = mongoose.model('Url', urlSchema);
