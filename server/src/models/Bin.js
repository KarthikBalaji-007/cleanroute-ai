const mongoose = require('mongoose');

const binSchema = new mongoose.Schema({
  label: {
    type: String,
    default: 'Unlabeled Bin',
    trim: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  capacity: {
    type: Number,
    required: true,
    default: 100
  },
  currentFillLevel: {
    type: Number,
    min: 0,
    max: 150,
    default: 0
  },
  fill_level: {
    type: Number,
    min: 0,
    max: 150,
    default: undefined
  },
  status: {
    type: String,
    enum: ['normal', 'warning', 'critical', 'overflow'],
    default: 'normal'
  },
  zone: {
    type: String,
    default: 'Default Zone',
    trim: true
  },
  lastCollected: {
    type: Date
  },
  last_collected: {
    type: Date,
    default: undefined
  }
}, { timestamps: true });

binSchema.index({ location: '2dsphere' });
binSchema.index({ status: 1 });
binSchema.index({ zone: 1 });

binSchema.pre('validate', function (next) {
  if (this.currentFillLevel === undefined && this.fill_level !== undefined) {
    this.currentFillLevel = this.fill_level;
  }
  if (!this.lastCollected && this.last_collected) {
    this.lastCollected = this.last_collected;
  }

  const fill = Number(this.currentFillLevel || 0);
  if (fill >= 100) this.status = 'overflow';
  else if (fill >= 90) this.status = 'critical';
  else if (fill >= 80) this.status = 'warning';
  else this.status = 'normal';

  next();
});

binSchema.post('init', function (doc) {
  if (doc.currentFillLevel === undefined && doc.fill_level !== undefined) {
    doc.currentFillLevel = doc.fill_level;
  }
  if (!doc.lastCollected && doc.last_collected) {
    doc.lastCollected = doc.last_collected;
  }
});

binSchema.methods.calculatePriority = function (nearbyReportCount = 0) {
  const fillScore = Math.min(Number(this.currentFillLevel || 0), 100) * 0.7;
  const ageHours = this.lastCollected
    ? (Date.now() - new Date(this.lastCollected).getTime()) / (1000 * 60 * 60)
    : 72;
  const ageScore = Math.min(ageHours / 72, 1) * 15;
  const reportScore = Math.min(Number(nearbyReportCount || 0), 5) * 3;

  return Math.round(Math.min(fillScore + ageScore + reportScore, 100));
};

module.exports = mongoose.model('Bin', binSchema);
