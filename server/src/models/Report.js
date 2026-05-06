const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],  // [longitude, latitude]
      required: [true, 'Location coordinates are required']
    }
  },
  category: {
    type: String,
    enum: ['overflow', 'illegal_dump', 'damage', 'other'],
    required: [true, 'Report category is required']
  },
  description: {
    type: String,
    maxlength: 1000,
    trim: true
  },
  images: [{
    type: String  // file paths or URLs
  }],
  status: {
    type: String,
    enum: ['submitted', 'verified', 'in_progress', 'resolved'],
    default: 'submitted'
  },
  priorityScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  resolvedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Geospatial and compound indexes
reportSchema.index({ location: '2dsphere' });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ userId: 1, createdAt: -1 });

// Auto-set resolvedAt when status changes to 'resolved'
reportSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status === 'resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Report', reportSchema);
