const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const User = require('../src/models/User');
const Bin = require('../src/models/Bin');
const Report = require('../src/models/Report');
const BinHistory = require('../src/models/BinHistory');
const Notification = require('../src/models/Notification');
const Route = require('../src/models/Route');

const now = new Date();
const demoBinLabelPattern = /^(CR-BLR-|BIN-(NO|SO|EA|WE|CE)-)/;

const users = [
  {
    name: 'CleanRoute Admin',
    email: 'admin@cleanroute.ai',
    password: 'admin123',
    role: 'admin'
  },
  {
    name: 'North Operations Lead',
    email: 'operator.north@cleanroute.ai',
    password: 'operator123',
    role: 'operator'
  },
  {
    name: 'South Operations Lead',
    email: 'operator.south@cleanroute.ai',
    password: 'operator123',
    role: 'operator'
  },
  {
    name: 'Demo Citizen',
    email: 'citizen@cleanroute.ai',
    password: 'citizen123',
    role: 'citizen'
  }
];

const binsData = [
  { label: 'CR-BLR-001 Indiranagar 100ft Road', area: 'Indiranagar', zone: 'East Zone', lat: 12.9784, lng: 77.6408, fill: 94, capacity: 120, collectedHoursAgo: 66 },
  { label: 'CR-BLR-002 Indiranagar Metro', area: 'Indiranagar', zone: 'East Zone', lat: 12.9779, lng: 77.6387, fill: 108, capacity: 100, collectedHoursAgo: 82 },
  { label: 'CR-BLR-003 Koramangala 5th Block', area: 'Koramangala', zone: 'South Zone', lat: 12.9349, lng: 77.6229, fill: 91, capacity: 120, collectedHoursAgo: 58 },
  { label: 'CR-BLR-004 Koramangala Forum', area: 'Koramangala', zone: 'South Zone', lat: 12.9344, lng: 77.6118, fill: 116, capacity: 150, collectedHoursAgo: 77 },
  { label: 'CR-BLR-005 HSR Layout Sector 2', area: 'HSR Layout', zone: 'South Zone', lat: 12.9121, lng: 77.6446, fill: 87, capacity: 100, collectedHoursAgo: 42 },
  { label: 'CR-BLR-006 Bellandur Lake Road', area: 'Bellandur', zone: 'East Zone', lat: 12.9304, lng: 77.6784, fill: 103, capacity: 150, collectedHoursAgo: 91 },
  { label: 'CR-BLR-007 Whitefield ITPL', area: 'Whitefield', zone: 'East Zone', lat: 12.9698, lng: 77.7500, fill: 76, capacity: 120, collectedHoursAgo: 31 },
  { label: 'CR-BLR-008 Marathahalli Bridge', area: 'Marathahalli', zone: 'East Zone', lat: 12.9591, lng: 77.6974, fill: 84, capacity: 100, collectedHoursAgo: 47 },
  { label: 'CR-BLR-009 MG Road Station', area: 'MG Road', zone: 'Central Zone', lat: 12.9756, lng: 77.6068, fill: 62, capacity: 100, collectedHoursAgo: 18 },
  { label: 'CR-BLR-010 Shivajinagar Bus Stand', area: 'Shivajinagar', zone: 'Central Zone', lat: 12.9857, lng: 77.6057, fill: 97, capacity: 120, collectedHoursAgo: 73 },
  { label: 'CR-BLR-011 Malleshwaram Market', area: 'Malleshwaram', zone: 'North Zone', lat: 13.0031, lng: 77.5643, fill: 68, capacity: 100, collectedHoursAgo: 25 },
  { label: 'CR-BLR-012 Hebbal Junction', area: 'Hebbal', zone: 'North Zone', lat: 13.0358, lng: 77.5970, fill: 112, capacity: 150, collectedHoursAgo: 88 },
  { label: 'CR-BLR-013 Yeshwanthpur Station', area: 'Yeshwanthpur', zone: 'North Zone', lat: 13.0250, lng: 77.5340, fill: 81, capacity: 120, collectedHoursAgo: 39 },
  { label: 'CR-BLR-014 Rajajinagar 1st Block', area: 'Rajajinagar', zone: 'West Zone', lat: 12.9915, lng: 77.5545, fill: 45, capacity: 100, collectedHoursAgo: 12 },
  { label: 'CR-BLR-015 Basavanagudi Gandhi Bazaar', area: 'Basavanagudi', zone: 'South Zone', lat: 12.9417, lng: 77.5755, fill: 35, capacity: 100, collectedHoursAgo: 10 },
  { label: 'CR-BLR-016 Jayanagar 4th Block', area: 'Jayanagar', zone: 'South Zone', lat: 12.9250, lng: 77.5938, fill: 72, capacity: 120, collectedHoursAgo: 28 },
  { label: 'CR-BLR-017 Electronic City Phase 1', area: 'Electronic City', zone: 'South Zone', lat: 12.8452, lng: 77.6602, fill: 89, capacity: 150, collectedHoursAgo: 53 },
  { label: 'CR-BLR-018 KR Puram Market', area: 'KR Puram', zone: 'East Zone', lat: 13.0076, lng: 77.6956, fill: 119, capacity: 150, collectedHoursAgo: 96 }
];

const reportsData = [
  { category: 'overflow', status: 'submitted', priorityScore: 88, lat: 12.9788, lng: 77.6413, daysAgo: 1, description: 'Overflowing public bin beside Indiranagar 100ft Road bus stop.' },
  { category: 'illegal_dump', status: 'verified', priorityScore: 76, lat: 12.9768, lng: 77.6391, daysAgo: 2, description: 'Construction debris dumped near Indiranagar metro service road.' },
  { category: 'overflow', status: 'in_progress', priorityScore: 92, lat: 12.9353, lng: 77.6232, daysAgo: 1, description: 'Waste spilling from bin near Koramangala 5th Block junction.' },
  { category: 'damage', status: 'resolved', priorityScore: 64, lat: 12.9347, lng: 77.6121, daysAgo: 5, description: 'Damaged bin lid outside Forum side entrance.' },
  { category: 'other', status: 'submitted', priorityScore: 59, lat: 12.9117, lng: 77.6461, daysAgo: 3, description: 'Strong odor from unattended waste near HSR Sector 2 park.' },
  { category: 'overflow', status: 'verified', priorityScore: 95, lat: 12.9308, lng: 77.6789, daysAgo: 1, description: 'Overflowing bin and loose bags along Bellandur Lake Road.' },
  { category: 'illegal_dump', status: 'in_progress', priorityScore: 83, lat: 12.9851, lng: 77.6064, daysAgo: 2, description: 'Mixed waste dumped beside Shivajinagar bus bay.' },
  { category: 'overflow', status: 'resolved', priorityScore: 71, lat: 13.0361, lng: 77.5974, daysAgo: 6, description: 'Hebbal junction bin was full after evening market activity.' },
  { category: 'damage', status: 'submitted', priorityScore: 52, lat: 13.0253, lng: 77.5348, daysAgo: 4, description: 'Wheel broken on bin outside Yeshwanthpur station exit.' },
  { category: 'other', status: 'verified', priorityScore: 48, lat: 12.9413, lng: 77.5751, daysAgo: 3, description: 'Street waste pile near Gandhi Bazaar flower market.' },
  { category: 'overflow', status: 'in_progress', priorityScore: 86, lat: 12.8459, lng: 77.6610, daysAgo: 2, description: 'Electronic City service lane bin nearing overflow.' },
  { category: 'illegal_dump', status: 'resolved', priorityScore: 67, lat: 13.0080, lng: 77.6961, daysAgo: 7, description: 'Illegal dumping behind KR Puram market loading area.' }
];

function hoursAgo(hours) {
  return new Date(now.getTime() - hours * 60 * 60 * 1000);
}

function daysAgo(days, hourOffset = 0) {
  return new Date(now.getTime() - (days * 24 + hourOffset) * 60 * 60 * 1000);
}

async function upsertDemoUsers() {
  const seededUsers = {};

  for (const user of users) {
    const password = await bcrypt.hash(user.password, 10);
    seededUsers[user.email] = await User.findOneAndUpdate(
      { email: user.email },
      {
        $set: {
          name: user.name,
          email: user.email,
          password,
          role: user.role
        }
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  }

  return seededUsers;
}

async function clearDemoOperationalData(userIds) {
  const demoBins = await Bin.find({ label: demoBinLabelPattern }).select('_id');
  const demoBinIds = demoBins.map((bin) => bin._id);

  await Promise.all([
    BinHistory.deleteMany({ binId: { $in: demoBinIds } }),
    Report.deleteMany({ userId: { $in: userIds } }),
    Notification.deleteMany({ userId: { $in: userIds } }),
    Route.deleteMany({})
  ]);

  await Bin.deleteMany({ label: demoBinLabelPattern });
}

async function createBins() {
  const bins = await Bin.insertMany(
    binsData.map((bin) => ({
      label: bin.label,
      location: {
        type: 'Point',
        coordinates: [bin.lng, bin.lat]
      },
      capacity: bin.capacity,
      currentFillLevel: bin.fill,
      fill_level: bin.fill,
      zone: `${bin.zone} - ${bin.area}`,
      lastCollected: hoursAgo(bin.collectedHoursAgo),
      last_collected: hoursAgo(bin.collectedHoursAgo)
    }))
  );

  const history = [];
  for (const bin of bins) {
    const baseFill = Number(bin.currentFillLevel || 0);

    for (let day = 6; day >= 0; day--) {
      const fillLevel = Math.max(12, Math.min(120, baseFill - day * 7 + ((day % 3) * 4)));
      history.push({
        binId: bin._id,
        fillLevel,
        timestamp: daysAgo(day, 9)
      });
    }
  }

  await BinHistory.insertMany(history);
  return { bins, historyCount: history.length };
}

async function createReports(citizenId) {
  return Report.insertMany(
    reportsData.map((report, index) => ({
      userId: citizenId,
      category: report.category,
      description: report.description,
      location: {
        type: 'Point',
        coordinates: [report.lng, report.lat]
      },
      status: report.status,
      priorityScore: report.priorityScore,
      images: [],
      resolvedAt: report.status === 'resolved' ? daysAgo(Math.max(report.daysAgo - 1, 0)) : undefined,
      createdAt: daysAgo(report.daysAgo, index % 5),
      updatedAt: daysAgo(Math.max(report.daysAgo - 1, 0), index % 3)
    }))
  );
}

async function createNotifications(adminId, citizenId, operatorIds) {
  return Notification.insertMany([
    {
      userId: adminId,
      type: 'bin_alert',
      message: 'Critical fill level detected at CR-BLR-002 Indiranagar Metro.',
      read: false,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2)
    },
    {
      userId: adminId,
      type: 'route_planned',
      message: 'Demo route DEMO-TRUCK-01 is ready with 7 high-priority stops.',
      read: true,
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(8)
    },
    {
      userId: operatorIds[0],
      type: 'bin_alert',
      message: 'Hebbal Junction and KR Puram Market need priority collection.',
      read: false,
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(4)
    },
    {
      userId: operatorIds[1],
      type: 'route_planned',
      message: 'South zone route includes Koramangala, HSR Layout, and Bellandur.',
      read: false,
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6)
    },
    {
      userId: citizenId,
      type: 'report_update',
      message: 'Your Bellandur overflow report has been verified.',
      read: false,
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(12)
    },
    {
      userId: citizenId,
      type: 'system',
      message: 'Thanks for helping keep Bangalore clean with CleanRoute AI.',
      read: true,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2)
    }
  ]);
}

async function createDemoRoute(bins) {
  const highPriorityBins = bins
    .filter((bin) => Number(bin.currentFillLevel || 0) >= 87)
    .slice(0, 7);

  return Route.create({
    vehicleId: 'DEMO-TRUCK-01',
    date: now,
    stops: highPriorityBins.map((bin, index) => ({
      order: index + 1,
      lng: bin.location.coordinates[0],
      lat: bin.location.coordinates[1],
      binId: bin._id,
      label: bin.label
    })),
    totalDistance: 24.7,
    estimatedTime: 86,
    status: 'planned'
  });
}

async function seedData() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/cleanroute';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    const seededUsers = await upsertDemoUsers();
    const userIds = Object.values(seededUsers).map((user) => user._id);

    await clearDemoOperationalData(userIds);
    console.log('Cleared prior CleanRoute demo records');

    const { bins, historyCount } = await createBins();
    const reports = await createReports(seededUsers['citizen@cleanroute.ai']._id);
    const notifications = await createNotifications(
      seededUsers['admin@cleanroute.ai']._id,
      seededUsers['citizen@cleanroute.ai']._id,
      [
        seededUsers['operator.north@cleanroute.ai']._id,
        seededUsers['operator.south@cleanroute.ai']._id
      ]
    );
    const route = await createDemoRoute(bins);

    const statusCounts = bins.reduce((counts, bin) => {
      counts[bin.status] = (counts[bin.status] || 0) + 1;
      return counts;
    }, {});

    console.log('');
    console.log('Seed complete');
    console.log(`Users upserted: ${users.length}`);
    console.log(`Bins created: ${bins.length}`);
    console.log(`Bin history records created: ${historyCount}`);
    console.log(`Reports created: ${reports.length}`);
    console.log(`Notifications created: ${notifications.length}`);
    console.log(`Routes created: 1 (${route.vehicleId})`);
    console.log(`Bin status mix: normal=${statusCounts.normal || 0}, warning=${statusCounts.warning || 0}, critical=${statusCounts.critical || 0}, overflow=${statusCounts.overflow || 0}`);
    console.log('');
    console.log('Demo credentials');
    console.log('Admin: admin@cleanroute.ai / admin123');
    console.log('Operator North: operator.north@cleanroute.ai / operator123');
    console.log('Operator South: operator.south@cleanroute.ai / operator123');
    console.log('Citizen: citizen@cleanroute.ai / citizen123');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedData();
