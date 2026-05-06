const cron = require('node-cron');
const Bin = require('../models/Bin');
const BinHistory = require('../models/BinHistory');
const Notification = require('../models/Notification');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Simulates fill-level changes for all bins.
 * Runs every 5 minutes — increases fill level by a random amount.
 */
const startBinSimulator = () => {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    try {
      const bins = await Bin.find();

      for (const bin of bins) {
        // Random increment between 1-8% per interval
        const increment = Math.random() * 7 + 1;
        const previousFill = bin.currentFillLevel;
        bin.currentFillLevel = Math.min(bin.currentFillLevel + increment, 150);

        await bin.save();

        // Log to history
        await BinHistory.create({
          binId: bin._id,
          fillLevel: Math.round(bin.currentFillLevel * 10) / 10
        });

        // Alert if just crossed critical threshold
        if (previousFill < 90 && bin.currentFillLevel >= 90) {
          // Notify all admins
          const admins = await User.find({ role: 'admin' });
          for (const admin of admins) {
            await Notification.create({
              userId: admin._id,
              type: 'bin_alert',
              message: `⚠️ Bin "${bin.label}" has reached ${Math.round(bin.currentFillLevel)}% fill level and requires attention.`
            });
          }
        }
      }

      logger.info('Bin simulator updated bins', { count: bins.length });
    } catch (error) {
      logger.error('Bin simulator error', { errorMessage: error.message });
    }
  });

  logger.info('Bin simulator started', { schedule: '*/5 * * * *' });
};

module.exports = { startBinSimulator };
