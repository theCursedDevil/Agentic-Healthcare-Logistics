/**
 * Seed script — 12 verified accommodations across Maharashtra hospitals.
 * Usage: node mockAccommodations.js
 */
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/healthcare';

const ACCOMMODATIONS = [
  // ── AIIMS Mumbai ──────────────────────────────────────────────
  {
    name: 'Sai Seva Ashram', type: 'Dharamshala',
    nearby_hospitals: ['AIIMS Mumbai', 'KEM Hospital'],
    address: 'Near AIIMS Mumbai main gate, Andheri East, Mumbai 400093',
    phone: '+91 22 2345 6789', contact_name: 'Seva Coordinator',
    price_per_night: 0, rating: 4.2, verified: true,
    verified_by: 'Maharashtra Health Department',
    capacity_beds: 60, available_beds: 20, male_beds: 35, female_beds: 25,
    amenities: ['Free meals', 'AC rooms', '24hr caretaker', 'Prayer hall', 'Hot water', 'Safe lockers'],
    ngo_registered: true, trust_name: 'Sai Seva Trust', lat: 19.1135, lng: 72.8712, distance_km: 0.4,
  },
  {
    name: 'Hospital Guest House', type: 'Hospital Hostel',
    nearby_hospitals: ['AIIMS Mumbai'],
    address: 'Inside AIIMS Mumbai campus, Andheri East, Mumbai 400093',
    phone: '+91 22 3456 7890', contact_name: 'Reception',
    price_per_night: 350, price_notes: 'Free for BPL card holders',
    rating: 4.5, verified: true, verified_by: 'AIIMS Mumbai Administration',
    capacity_beds: 30, available_beds: 8, male_beds: 15, female_beds: 15,
    amenities: ['AC', 'Wi-Fi', '24hr reception', 'Attached bath', 'TV', 'Meals optional'],
    lat: 19.1138, lng: 72.8718, distance_km: 0.1,
  },
  {
    name: 'Andheri Dharamshala', type: 'Dharamshala',
    nearby_hospitals: ['AIIMS Mumbai'],
    address: 'Station Road, Andheri East, Mumbai 400069',
    phone: '+91 22 6789 0123',
    price_per_night: 100, rating: 3.8, verified: true,
    capacity_beds: 40, available_beds: 15, male_beds: 25, female_beds: 15,
    amenities: ['Hot water', 'Meals available', 'Near railway station'],
    lat: 19.1142, lng: 72.8481, distance_km: 2.1,
  },

  // ── KEM / Parel Mumbai ────────────────────────────────────────
  {
    name: 'Shanti Niwas Dharamshala', type: 'Dharamshala',
    nearby_hospitals: ['KEM Hospital', 'Nair Hospital', 'Tata Memorial Hospital'],
    address: '200m south gate, Hospital Road, Parel, Mumbai 400012',
    phone: '+91 22 4567 8901', contact_name: 'Manager',
    price_per_night: 150, rating: 3.9, verified: true,
    verified_by: 'Brihanmumbai Municipal Corporation',
    capacity_beds: 80, available_beds: 35, male_beds: 45, female_beds: 35,
    amenities: ['Meals available', 'Hot water', 'Safe lockers', 'Fans', 'Common bathroom'],
    lat: 19.0016, lng: 72.8409, distance_km: 0.8,
  },
  {
    name: 'Seva Mandir Trust Shelter', type: 'NGO Shelter',
    nearby_hospitals: ['KEM Hospital', 'Nair Hospital', 'Tata Memorial Hospital'],
    address: 'Trust Road, Behind KEM Hospital, Parel, Mumbai 400012',
    phone: '+91 22 5678 9012',
    price_per_night: 0, price_notes: 'Completely free — 3 meals included',
    rating: 4.0, verified: true, verified_by: 'Tata Trusts',
    capacity_beds: 120, available_beds: 50, male_beds: 65, female_beds: 55,
    amenities: ['Free meals', 'Dormitory beds', 'Medical support', 'Counsellor', 'Child-friendly'],
    ngo_registered: true, ngo_reg_number: 'NGO-MH-2018-4521',
    lat: 19.0012, lng: 72.8413, distance_km: 1.2,
  },
  {
    name: 'Parel Sevashram', type: 'Dharamshala',
    nearby_hospitals: ['Tata Memorial Hospital', 'KEM Hospital'],
    address: 'N.M. Joshi Marg, Lower Parel, Mumbai 400013',
    phone: '+91 22 6789 1234',
    price_per_night: 200, rating: 4.1, verified: true,
    capacity_beds: 50, available_beds: 18,
    amenities: ['AC', 'Hot water', 'Meals available', '24hr security', 'Lockers'],
    lat: 19.0035, lng: 72.8402, distance_km: 0.6,
  },

  // ── Tata Memorial ─────────────────────────────────────────────
  {
    name: 'Cancer Patients Aid Association Shelter', type: 'NGO Shelter',
    nearby_hospitals: ['Tata Memorial Hospital'],
    address: 'Opposite Tata Hospital, Parel, Mumbai 400012',
    phone: '+91 22 2413 3456',
    price_per_night: 0, price_notes: 'Free for cancer patients and one attendant',
    rating: 4.6, verified: true, verified_by: 'CPAA Mumbai',
    capacity_beds: 200, available_beds: 40,
    amenities: ['Free meals', 'Counselling', 'Wheelchair access', 'Cancer support services', '24hr staff'],
    ngo_registered: true, trust_name: 'CPAA — Cancer Patients Aid Association',
    lat: 19.0047, lng: 72.8416, distance_km: 0.05,
  },

  // ── Sassoon Hospital Pune ─────────────────────────────────────
  {
    name: 'Pune Municipal Dharamshala', type: 'Dharamshala',
    nearby_hospitals: ['Sassoon Hospital Pune'],
    address: 'Near Sassoon Hospital, Pune 411001',
    phone: '+91 20 2612 5678',
    price_per_night: 0, rating: 3.7, verified: true,
    capacity_beds: 100, available_beds: 30,
    amenities: ['Free beds', 'Common bathroom', 'Near hospital gate'],
    lat: 18.5228, lng: 73.8592, distance_km: 0.3,
  },
  {
    name: 'Deccan Guest House', type: 'Guest House',
    nearby_hospitals: ['Sassoon Hospital Pune', 'Ruby Hall Clinic'],
    address: 'Deccan Gymkhana, Pune 411004',
    phone: '+91 20 2553 4567',
    price_per_night: 450, rating: 4.2, verified: true,
    capacity_beds: 20, available_beds: 6,
    amenities: ['AC', 'Wi-Fi', 'Meals', 'Near Deccan bus stop'],
    lat: 18.5167, lng: 73.8420, distance_km: 2.8,
  },

  // ── Nagpur ────────────────────────────────────────────────────
  {
    name: 'Nagpur Medical College Dharamshala', type: 'Dharamshala',
    nearby_hospitals: ['GMCH Nagpur', 'Mayo Hospital Nagpur'],
    address: 'Medical Square, Nagpur 440003',
    phone: '+91 712 2744 5678',
    price_per_night: 50, rating: 3.6, verified: true,
    capacity_beds: 150, available_beds: 60,
    amenities: ['Meals available', 'Common bathroom', 'Near bus stand'],
    lat: 21.1360, lng: 79.0825, distance_km: 0.5,
  },

  // ── Aurangabad ────────────────────────────────────────────────
  {
    name: 'Government Medical College Shelter', type: 'Dharamshala',
    nearby_hospitals: ['Government Medical College Aurangabad'],
    address: 'GMC Campus, Aurangabad 431001',
    phone: '+91 240 2334 5678',
    price_per_night: 0, rating: 3.5, verified: true,
    capacity_beds: 80, available_beds: 25,
    amenities: ['Free beds', 'Meals at subsidised rate'],
    lat: 19.8763, lng: 75.3435, distance_km: 0.1,
  },

  // ── Nashik ────────────────────────────────────────────────────
  {
    name: 'Nashik Civil Hospital Dharamshala', type: 'Dharamshala',
    nearby_hospitals: ['Civil Hospital Nashik', 'Dr. Vasantrao Pawar Medical College'],
    address: 'Near Civil Hospital, Nashik 422001',
    phone: '+91 253 2311 2345',
    price_per_night: 0, rating: 3.8, verified: true,
    capacity_beds: 60, available_beds: 22,
    amenities: ['Free beds', 'Meals available', 'Common bathroom'],
    lat: 20.0011, lng: 73.7859, distance_km: 0.2,
  },
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');
  const db = mongoose.connection.db;

  await db.collection('accommodations').deleteMany({});
  const result = await db.collection('accommodations').insertMany(
    ACCOMMODATIONS.map(a => ({ ...a, createdAt: new Date(), updatedAt: new Date() }))
  );
  console.log(`✓ ${result.insertedCount} accommodations seeded`);

  // Create text indexes
  await db.collection('accommodations').createIndex(
    { nearby_hospitals: 'text', name: 'text', type: 'text' },
    { name: 'accommodation_text' }
  );
  await db.collection('accommodations').createIndex({ lat: 1, lng: 1 });
  console.log('✓ Indexes created');

  const free = ACCOMMODATIONS.filter(a => a.price_per_night === 0).length;
  console.log(`  ${free} free, ${ACCOMMODATIONS.length - free} paid accommodations`);

  await mongoose.disconnect();
  console.log('\n✅ Accommodation seed complete');
}

seed().catch(err => { console.error(err); process.exit(1); });
