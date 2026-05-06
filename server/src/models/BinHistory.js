const mongoose = require('mongoose');

const binHistorySchema = new mongoose.Schema({
  binId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bin',
    required: true
  },
  fillLevel: {
    type: Number,
    required: true,
    min: 0
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

binHistorySchema.index({ binId: 1, timestamp: -1 });

module.exports = mongoose.model('BinHistory', binHistorySchema);
