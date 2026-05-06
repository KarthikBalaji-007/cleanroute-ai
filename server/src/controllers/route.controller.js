const axios = require('axios');
const Bin = require('../models/Bin');
const BinHistory = require('../models/BinHistory');
const Report = require('../models/Report');
const Route = require('../models/Route');
const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');
const logger = require('../utils/logger');

/**
 * Plan optimized routes
 * POST /api/routes/plan
 */
const planRoutes = async (req, res, next) => {
  try {
    const {
      vehicleCount = 2,
      vehicleCapacity = 500,
      depot = { lat: 12.9716, lng: 77.5946 },
      priorityThreshold = 70
    } = req.body;

    // 1. Gather high-priority bins
    const allBins = await Bin.find({
      status: { $in: ['warning', 'critical', 'overflow'] }
    }).select('label location capacity currentFillLevel fill_level status zone lastCollected last_collected');

    // Calculate priority and filter
    const priorityBins = [];
    for (const bin of allBins) {
      const reportCount = await Report.countDocuments({
        location: {
          $near: {
            $geometry: bin.location,
            $maxDistance: 100
          }
        },
        status: { $in: ['submitted', 'verified'] },
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }).catch(() => 0);

      const priority = bin.calculatePriority(reportCount);
      if (priority >= priorityThreshold) {
        priorityBins.push({
          id: bin._id.toString(),
          lat: bin.location.coordinates[1],
          lng: bin.location.coordinates[0],
          demand: Math.round(bin.currentFillLevel * bin.capacity / 100),
          label: bin.label,
          priority
        });
      }
    }

    // 2. Also include unresolved report locations
    const pendingReports = await Report.find({
      status: { $in: ['submitted', 'verified'] }
    })
      .select('category location priorityScore')
      .lean();

    const reportNodes = pendingReports.map(r => ({
      id: `report-${r._id}`,
      lat: r.location.coordinates[1],
      lng: r.location.coordinates[0],
      demand: 20,  // default small demand for reports
      label: `Report: ${r.category}`,
      reportId: r._id.toString(),
      priority: r.priorityScore
    }));

    const allNodes = [...priorityBins, ...reportNodes];

    if (allNodes.length === 0) {
      return res.json({
        success: true,
        message: 'No bins or reports require collection at this time.',
        data: { routes: [] }
      });
    }

    // 3. Call route optimization engine
    let routes;
    try {
      const routeEngineUrl = process.env.ROUTE_ENGINE_URL;
      const response = await axios.post(`${routeEngineUrl}/optimize`, {
        depot,
        nodes: allNodes,
        vehicleCount,
        vehicleCapacity
      }, { timeout: 30000 });

      routes = response.data.routes;
    } catch (engineError) {
      logger.warn('Route engine unavailable, using fallback heuristic', {
        errorMessage: engineError.message,
        routeEngineUrl: process.env.ROUTE_ENGINE_URL
      });
      routes = fallbackRouting(allNodes, vehicleCount, depot);
    }

    // 4. Save routes to database
    const savedRoutes = [];
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      const saved = await Route.create({
        vehicleId: route.vehicleId || `TRUCK-${String(i + 1).padStart(2, '0')}`,
        date: new Date(),
        stops: route.stops.map((stop, idx) => ({
          order: idx + 1,
          lat: stop.lat,
          lng: stop.lng,
          binId: stop.binId || undefined,
          reportId: stop.reportId || undefined,
          label: stop.label
        })),
        totalDistance: route.totalDistance || 0,
        estimatedTime: route.estimatedTime || 0
      });
      savedRoutes.push(saved);
    }

    // 5. Notify
    try {
      const io = getIO();
      io.to('admin').emit('routes:planned', {
        count: savedRoutes.length,
        totalStops: allNodes.length
      });
    } catch (e) { /* not critical */ }

    res.json({
      success: true,
      data: {
        routes: savedRoutes,
        summary: {
          vehiclesUsed: savedRoutes.length,
          totalStops: allNodes.length,
          totalDistance: savedRoutes.reduce((s, r) => s + r.totalDistance, 0).toFixed(2)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all routes
 * GET /api/routes
 */
const getRoutes = async (req, res, next) => {
  try {
    const { status, date } = req.query;
    let query = {};
    if (status) query.status = status;
    if (date) {
      const d = new Date(date);
      query.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999))
      };
    }

    const routes = await Route.find(query)
      .select('vehicleId date stops totalDistance estimatedTime status createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, count: routes.length, data: routes });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single route
 * GET /api/routes/:id
 */
const getRoute = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ success: false, error: 'Route not found' });
    }
    res.json({ success: true, data: route });
  } catch (error) {
    next(error);
  }
};

/**
 * Update route status
 * PUT /api/routes/:id/status
 */
const updateRouteStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ success: false, error: 'Route not found' });
    }

    route.status = status;

    // If completed, reset bins on this route
    if (status === 'completed') {
      for (const stop of route.stops) {
        stop.completed = true;
        stop.completedAt = stop.completedAt || new Date();
        if (stop.binId) {
          const bin = await Bin.findById(stop.binId);
          if (bin) {
            bin.currentFillLevel = 0;
            bin.lastCollected = new Date();
            await bin.save();
            await BinHistory.create({ binId: bin._id, fillLevel: 0 });
          }
        }
        if (stop.reportId) {
          await Report.findByIdAndUpdate(stop.reportId, {
            status: 'resolved',
            resolvedAt: new Date()
          });
        }
      }
    }

    await route.save();
    res.json({ success: true, data: route });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark a single route stop completed
 * PUT /api/routes/:id/stops/:order/complete
 */
const completeRouteStop = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id)
      .select('vehicleId date stops totalDistance estimatedTime status createdAt updatedAt')
      .lean();
    if (!route) {
      return res.status(404).json({ success: false, error: 'Route not found' });
    }

    const stopOrder = Number(req.params.order);
    const stop = route.stops.find((item) => Number(item.order) === stopOrder);
    if (!stop) {
      return res.status(404).json({ success: false, error: 'Route stop not found' });
    }

    stop.completed = true;
    stop.completedAt = new Date();

    if (route.status === 'planned') {
      route.status = 'in_progress';
    }

    if (stop.binId) {
      const bin = await Bin.findById(stop.binId);
      if (bin) {
        bin.currentFillLevel = 0;
        bin.lastCollected = new Date();
        await bin.save();
        await BinHistory.create({ binId: bin._id, fillLevel: 0 });
      }
    }

    if (stop.reportId) {
      await Report.findByIdAndUpdate(stop.reportId, {
        status: 'resolved',
        resolvedAt: new Date()
      });
    }

    if (route.stops.length > 0 && route.stops.every((item) => item.completed)) {
      route.status = 'completed';
    }

    await route.save();
    res.json({ success: true, data: route });
  } catch (error) {
    next(error);
  }
};

// ─── Fallback Heuristic (Nearest Neighbor) ───────────

function fallbackRouting(nodes, vehicleCount, depot) {
  const routes = [];
  const nodesPerVehicle = Math.ceil(nodes.length / vehicleCount);
  const sortedNodes = [...nodes].sort((a, b) => b.priority - a.priority);

  for (let v = 0; v < vehicleCount; v++) {
    const chunk = sortedNodes.slice(v * nodesPerVehicle, (v + 1) * nodesPerVehicle);
    if (chunk.length === 0) continue;

    // Simple nearest-neighbor ordering from depot
    const ordered = [];
    let current = { lat: depot.lat, lng: depot.lng };
    const remaining = [...chunk];

    while (remaining.length > 0) {
      let nearestIdx = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversine(current.lat, current.lng, remaining[i].lat, remaining[i].lng);
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      }
      ordered.push(remaining[nearestIdx]);
      current = remaining[nearestIdx];
      remaining.splice(nearestIdx, 1);
    }

    const totalDist = computeTotalDistance(depot, ordered);

    routes.push({
      vehicleId: `TRUCK-${String(v + 1).padStart(2, '0')}`,
      stops: ordered.map(n => ({
        lat: n.lat,
        lng: n.lng,
        binId: n.id && !n.id.startsWith('report-') ? n.id : undefined,
        reportId: n.reportId || undefined,
        label: n.label
      })),
      totalDistance: parseFloat(totalDist.toFixed(2)),
      estimatedTime: Math.round(totalDist / 30 * 60) // ~30 km/h average
    });
  }

  return routes;
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeTotalDistance(depot, stops) {
  let total = 0;
  let prev = depot;
  for (const s of stops) {
    total += haversine(prev.lat, prev.lng, s.lat, s.lng);
    prev = s;
  }
  total += haversine(prev.lat, prev.lng, depot.lat, depot.lng); // return to depot
  return total;
}

module.exports = { planRoutes, getRoutes, getRoute, updateRouteStatus, completeRouteStop };
