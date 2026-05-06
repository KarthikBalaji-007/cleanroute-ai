const Bin = require('../models/Bin');
const BinHistory = require('../models/BinHistory');
const Report = require('../models/Report');

/**
 * Get all bins with optional filtering
 * GET /api/bins?status=critical&zone=north
 */
const getBins = async (req, res, next) => {
  try {
    const { status, zone, near, radius } = req.query;
    let query = {};

    if (status) query.status = status;
    if (zone) query.zone = { $regex: zone, $options: 'i' };

    // Geospatial: find bins near a point
    if (near) {
      const [lat, lng] = near.split(',').map(Number);
      const radiusKm = Number(radius) || 5;
      query.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusKm * 1000
        }
      };
    }

    const bins = await Bin.find(query)
      .select('label location capacity currentFillLevel fill_level status zone lastCollected last_collected createdAt updatedAt')
      .sort({ currentFillLevel: -1 });

    // Compute priority for each bin
    const binsWithPriority = await Promise.all(
      bins.map(async (bin) => {
        const reportCount = await Report.countDocuments({
          location: {
            $near: {
              $geometry: bin.location,
              $maxDistance: 100  // reports within 100m of bin
            }
          },
          status: { $in: ['submitted', 'verified'] },
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }).catch(() => 0);

        return {
          ...bin.toObject(),
          priorityScore: bin.calculatePriority(reportCount)
        };
      })
    );

    res.json({ success: true, count: binsWithPriority.length, data: binsWithPriority });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single bin
 * GET /api/bins/:id
 */
const getBin = async (req, res, next) => {
  try {
    const bin = await Bin.findById(req.params.id)
      .select('label location capacity currentFillLevel fill_level status zone lastCollected last_collected createdAt updatedAt')
      .lean();
    if (!bin) {
      return res.status(404).json({ success: false, error: 'Bin not found' });
    }
    res.json({ success: true, data: bin });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new bin (admin)
 * POST /api/bins
 */
const createBin = async (req, res, next) => {
  try {
    const { label, latitude, longitude, capacity, zone } = req.body;

    const bin = await Bin.create({
      label,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude]
      },
      capacity: capacity || 100,
      zone: zone || 'Default Zone'
    });

    res.status(201).json({ success: true, data: bin });
  } catch (error) {
    next(error);
  }
};

/**
 * Update bin (fill level, location, etc.)
 * PUT /api/bins/:id
 */
const updateBin = async (req, res, next) => {
  try {
    const { currentFillLevel, label, capacity, zone, latitude, longitude, lastCollected } = req.body;
    const bin = await Bin.findById(req.params.id);

    if (!bin) {
      return res.status(404).json({ success: false, error: 'Bin not found' });
    }

    if (currentFillLevel !== undefined) bin.currentFillLevel = currentFillLevel;
    if (label) bin.label = label;
    if (capacity) bin.capacity = capacity;
    if (zone) bin.zone = zone;
    if (latitude && longitude) {
      bin.location = { type: 'Point', coordinates: [longitude, latitude] };
    }
    if (lastCollected) bin.lastCollected = lastCollected;

    await bin.save();

    // Log history
    if (currentFillLevel !== undefined) {
      await BinHistory.create({ binId: bin._id, fillLevel: bin.currentFillLevel });
    }

    res.json({ success: true, data: bin });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete bin (admin)
 * DELETE /api/bins/:id
 */
const deleteBin = async (req, res, next) => {
  try {
    const bin = await Bin.findByIdAndDelete(req.params.id);
    if (!bin) {
      return res.status(404).json({ success: false, error: 'Bin not found' });
    }
    // Clean up history
    await BinHistory.deleteMany({ binId: req.params.id });
    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

/**
 * Get bin fill-level history
 * GET /api/bins/:id/history
 */
const getBinHistory = async (req, res, next) => {
  try {
    const history = await BinHistory.find({ binId: req.params.id })
      .select('binId fillLevel timestamp')
      .sort({ timestamp: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, count: history.length, data: history });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark bin as collected (reset fill level)
 * POST /api/bins/:id/collect
 */
const collectBin = async (req, res, next) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({ success: false, error: 'Bin not found' });
    }

    bin.currentFillLevel = 0;
    bin.lastCollected = new Date();
    await bin.save();

    // Log history
    await BinHistory.create({ binId: bin._id, fillLevel: 0 });

    res.json({ success: true, data: bin });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBins, getBin, createBin, updateBin, deleteBin, getBinHistory, collectBin };
