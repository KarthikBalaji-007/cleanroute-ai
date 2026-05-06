const axios = require('axios');

async function testE2E() {
  console.log('🔄 Starting API End-to-End Test');

  try {
    // 1. Log in as admin
    console.log('1️⃣ Logging in as Admin...');
    const loginRes = await axios.post('http://localhost:5005/api/auth/login', {
      email: 'admin@cleanroute.ai',
      password: 'admin123'
    });
    const token = loginRes.data.data.token;
    console.log('✅ Admin Logged In. Token received.');

    // Configure axios defaults
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    // 2. Fetch Bins Tracking
    console.log('\n2️⃣ Fetching all tracked Bins...');
    const binsRes = await axios.get('http://localhost:5005/api/bins');
    const bins = binsRes.data.data;
    console.log(`✅ Loaded ${bins.length} bins!`);
    console.log(`First bin status: ${bins[0].label} - Fill: ${bins[0].currentFillLevel}%`);

    // 3. Plan a Route (Triggers OR-Tools via HTTP fallback or actual HTTP to Python engine)
    console.log('\n3️⃣ Triggering OR-Tools Route AI Solver...');
    const routeRes = await axios.post('http://localhost:5005/api/routes/plan', {
      vehicleCount: 2,
      vehicleCapacity: 500,
      priorityThreshold: 50, // lower threshold to force routing some bins
      depot: { lat: 12.9716, lng: 77.5946 }
    });

    const routes = routeRes.data.data;
    console.log('✅ Route Engine successful!');
    console.log(`Generated ${routes.routes?.length || routes.length} routes.`);

    if(routes.routes && routes.routes.length > 0) {
      console.log(`\nRoute 1 Summary:\n  Vehicle: ${routes.routes[0].vehicleId}\n  Stops: ${routes.routes[0].stops.length}\n  Distance: ${routes.routes[0].totalDistance} km`);
      console.log('  Waypoints: ' + routes.routes[0].stops.map(s => s.label).join(' -> '));
    }

    console.log('\n🎉 E2E Test Successfully Completed!');
  } catch (error) {
    console.error('❌ E2E Test Failed:', error.response?.data || error.message);
  }
}

testE2E();
