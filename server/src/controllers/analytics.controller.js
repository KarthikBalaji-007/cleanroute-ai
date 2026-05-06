const Bin = require('../models/Bin');
const Report = require('../models/Report');
const Route = require('../models/Route');
const BinHistory = require('../models/BinHistory');

/**
 * Dashboard summary KPIs
 * GET /api/analytics/summary
 */
const getSummary = async (req, res, next) => {
  try {
    const totalBins = await Bin.countDocuments();
    const criticalBins = await Bin.countDocuments({ status: { $in: ['critical', 'overflow'] } });
    const warningBins = await Bin.countDocuments({ status: 'warning' });

    const totalReports = await Report.countDocuments();
    const openReports = await Report.countDocuments({ status: { $in: ['submitted', 'verified', 'in_progress'] } });
    const resolvedReports = await Report.countDocuments({ status: 'resolved' });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const routesToday = await Route.countDocuments({ createdAt: { $gte: todayStart } });

    // Average fill level
    const avgResult = await Bin.aggregate([
      { $group: { _id: null, avg: { $avg: '$currentFillLevel' } } }
    ]);
    const avgFillLevel = avgResult.length > 0 ? Math.round(avgResult[0].avg) : 0;

    res.json({
      success: true,
      data: {
        totalBins,
        criticalBins,
        warningBins,
        totalReports,
        openReports,
        resolvedReports,
        routesToday,
        avgFillLevel
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fill-level trends by zone
 * GET /api/analytics/trends?days=7
 */
const getTrends = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const trends = await BinHistory.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $lookup: {
          from: 'bins',
          localField: 'binId',
          foreignField: '_id',
          as: 'bin'
        }
      },
      { $unwind: '$bin' },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            zone: '$bin.zone'
          },
          avgFill: { $avg: '$fillLevel' }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    res.json({ success: true, data: trends });
  } catch (error) {
    next(error);
  }
};

/**
 * Report statistics
 * GET /api/analytics/reports
 */
const getReportStats = async (req, res, next) => {
  try {
    const byCategory = await Report.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    const byStatus = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Average resolution time (in hours)
    const resolutionTime = await Report.aggregate([
      { $match: { status: 'resolved', resolvedAt: { $exists: true } } },
      {
        $project: {
          timeDiff: { $subtract: ['$resolvedAt', '$createdAt'] }
        }
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: '$timeDiff' }
        }
      }
    ]);
    const avgResolutionHours = resolutionTime.length > 0
      ? Math.round(resolutionTime[0].avgTime / (1000 * 60 * 60) * 10) / 10
      : 0;

    res.json({
      success: true,
      data: {
        byCategory,
        byStatus,
        avgResolutionHours
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Heatmap data (bins with fill levels and locations)
 * GET /api/analytics/heatmap
 */
const getHeatmapData = async (req, res, next) => {
  try {
    const bins = await Bin.find({}, 'location currentFillLevel status zone').lean();
    const heatpoints = bins.map(b => ({
      lat: b.location.coordinates[1],
      lng: b.location.coordinates[0],
      intensity: b.currentFillLevel / 100
    }));
    res.json({ success: true, count: heatpoints.length, data: heatpoints });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getTrends, getReportStats, getHeatmapData };
