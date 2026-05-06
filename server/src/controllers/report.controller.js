const Report = require('../models/Report');
const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');

/**
 * Submit a new report (citizen)
 * POST /api/reports
 */
const createReport = async (req, res, next) => {
  try {
    const { category, description, latitude, longitude } = req.body;
    const validCategories = ['overflow', 'illegal_dump', 'damage', 'other'];
    const parsedLatitude = Number(latitude);
    const parsedLongitude = Number(longitude);

    if (!category || !validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'Please choose a valid issue category.'
      });
    }

    if (latitude === undefined || longitude === undefined || Number.isNaN(parsedLatitude) || Number.isNaN(parsedLongitude)) {
      return res.status(400).json({
        success: false,
        error: 'Please select a valid report location.'
      });
    }

    // Handle uploaded images
    const images = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

    const report = await Report.create({
      userId: req.user._id,
      category,
      description,
      location: {
        type: 'Point',
        coordinates: [parsedLongitude, parsedLatitude]
      },
      images
    });

    // Compute initial priority
    report.priorityScore = computeReportPriority(report);
    await report.save();

    // Notify admins
    try {
      const io = getIO();
      io.to('admin').emit('new:report', {
        reportId: report._id,
        category: report.category,
        location: report.location
      });
    } catch (e) { /* socket not critical */ }

    res.status(201).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all reports (admin) with filters
 * GET /api/reports?status=submitted&category=overflow
 */
const getReports = async (req, res, next) => {
  try {
    const { status, category, page = 1, limit = 50 } = req.query;
    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    let query = {};

    if (status) query.status = status;
    if (category) query.category = category;

    const reports = await Report.find(query)
      .select('userId category description images status priorityScore resolvedAt location createdAt updatedAt')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      count: reports.length,
      total,
      page: pageNumber,
      data: reports
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get citizen's own reports
 * GET /api/reports/mine
 */
const getMyReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ userId: req.user._id })
      .select('category description images status priorityScore resolvedAt location createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, count: reports.length, data: reports });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single report
 * GET /api/reports/:id
 */
const getReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id)
      .select('userId category description images status priorityScore resolvedAt location createdAt updatedAt')
      .populate('userId', 'name email')
      .lean();
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

/**
 * Update report status (admin)
 * PUT /api/reports/:id/status
 */
const updateReportStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['submitted', 'verified', 'in_progress', 'resolved'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }

    report.status = status;
    await report.save();

    // Notify the citizen who submitted the report
    await Notification.create({
      userId: report.userId,
      type: 'report_update',
      message: `Your report has been updated to "${status}".`
    });

    try {
      const io = getIO();
      io.to(`user:${report.userId}`).emit('report:update', {
        reportId: report._id,
        status
      });
    } catch (e) { /* socket not critical */ }

    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// ─── Helpers ─────────────────────────────────────────

function computeReportPriority(report) {
  let score = 50; // base
  if (report.category === 'overflow') score += 20;
  if (report.category === 'illegal_dump') score += 15;
  if (report.images && report.images.length > 0) score += 10;
  return Math.min(score, 100);
}

module.exports = { createReport, getReports, getMyReports, getReport, updateReportStatus };
