const mongoose = require('mongoose');

const routeStopSchema = new mongoose.Schema({
  order: { type: Number, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  binId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bin' },
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Report' },
  label: { type: String },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date }
}, { _id: false });

const routeSchema = new mongoose.Schema({
  vehicleId: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  stops: [routeStopSchema],
  totalDistance: {
    type: Number,  // km
    default: 0
  },
  estimatedTime: {
    type: Number,  // minutes
    default: 0
  },
  status: {
    type: String,
    enum: ['planned', 'in_progress', 'completed'],
    default: 'planned'
  }
}, {
  timestamps: true
});

routeSchema.index({ date: -1 });
routeSchema.index({ status: 1 });

module.exports = mongoose.model('Route', routeSchema);
