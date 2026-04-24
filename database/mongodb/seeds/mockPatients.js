/**
 * Seed script — run with: node mockPatients.js
 * Inserts demo patient, itinerary and accommodation records.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/healthcare';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const db = mongoose.connection.db;

  // ── Demo Users ──────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Demo@1234', 12);
  await db.collection('users').deleteMany({ email: { $in: ['demo@healthcare.in', 'doctor@healthcare.in'] } });
  await db.collection('users').insertMany([
    {
      firstName: 'Arjun', lastName: 'Sharma',
      email: 'demo@healthcare.in', password: passwordHash,
      role: 'patient', phone: '+91 9876543210',
      language: 'hi-IN', isActive: true, profileComplete: true,
      createdAt: new Date(), updatedAt: new Date(),
    },
    {
      firstName: 'Dr. Priya', lastName: 'Mehta',
      email: 'doctor@healthcare.in', password: passwordHash,
      role: 'doctor', phone: '+91 9123456789',
      language: 'en-IN', isActive: true, profileComplete: true,
      createdAt: new Date(), updatedAt: new Date(),
    },
  ]);
  console.log('✓ Users seeded');

  // ── Accommodations ──────────────────────────────────────────────
  await db.collection('accommodations').deleteMany({});
  await db.collection('accommodations').insertMany([
    {
      name: 'Sai Seva Ashram', type: 'Dharamshala',
      nearby_hospitals: ['AIIMS Mumbai', 'KEM Hospital'],
      address: 'Near AIIMS Mumbai main gate, Andheri East',
      phone: '+91 22 2345 6789', price_per_night: 0,
      rating: 4.2, verified: true, capacity_beds: 60, available_beds: 20,
      amenities: ['Free meals', 'AC rooms', '24hr caretaker', 'Prayer hall'],
      lat: 19.1135, lng: 72.8712,
    },
    {
      name: 'Hospital Guest House', type: 'Guest House',
      nearby_hospitals: ['AIIMS Mumbai'],
      address: 'Inside AIIMS Mumbai campus, Andheri East',
      phone: '+91 22 3456 7890', price_per_night: 350,
      rating: 4.5, verified: true, capacity_beds: 30, available_beds: 8,
      amenities: ['AC', 'Wi-Fi', '24hr reception', 'Attached bath'],
      lat: 19.1138, lng: 72.8718,
    },
    {
      name: 'Shanti Niwas Dharamshala', type: 'Dharamshala',
      nearby_hospitals: ['AIIMS Mumbai', 'Nair Hospital'],
      address: '200m south gate, Hospital Road, Parel',
      phone: '+91 22 4567 8901', price_per_night: 150,
      rating: 3.9, verified: true, capacity_beds: 80, available_beds: 35,
      amenities: ['Meals available', 'Hot water', 'Safe lockers'],
      lat: 19.0016, lng: 72.8409,
    },
    {
      name: 'Seva Mandir Trust Shelter', type: 'NGO Shelter',
      nearby_hospitals: ['KEM Hospital', 'Nair Hospital', 'Tata Memorial Hospital'],
      address: 'Trust Road, Behind KEM Hospital, Parel',
      phone: '+91 22 5678 9012', price_per_night: 0,
      rating: 4.0, verified: true, capacity_beds: 120, available_beds: 50,
      amenities: ['Free meals', 'Dormitory beds', 'Medical support'],
      ngo_registered: true,
      lat: 19.0012, lng: 72.8413,
    },
  ]);
  console.log('✓ Accommodations seeded');

  // ── Hospitals ───────────────────────────────────────────────────
  await db.collection('hospitals').deleteMany({});
  await db.collection('hospitals').insertMany([
    { name: 'AIIMS Mumbai', type: 'Government / AIIMS', beds: 1300,
      address: 'Opp. Marol Depot, Andheri East, Mumbai',
      phone: '+91 22 6540 0000', emergency: '+91 22 6540 0111',
      departments: ['Cardiology','Oncology','Orthopedics','Neurology','General Surgery','Pediatrics'],
      opd_timings: 'Mon–Sat 08:00 AM – 01:00 PM',
      lat: 19.1141, lng: 72.8715 },
    { name: 'KEM Hospital', type: 'Government / Municipal', beds: 1800,
      address: 'Acharya Donde Marg, Parel, Mumbai',
      phone: '+91 22 2410 7000', emergency: '+91 22 2410 7070',
      departments: ['General Medicine','Surgery','Orthopedics','Cardiology','Pediatrics'],
      opd_timings: 'Mon–Sat 08:00 AM – 12:00 PM',
      lat: 19.0014, lng: 72.8411 },
    { name: 'Tata Memorial Hospital', type: 'Government / Specialist', beds: 629,
      address: 'Dr. Ernest Borges Road, Parel, Mumbai',
      phone: '+91 22 2417 7000', emergency: '+91 22 2417 7000',
      departments: ['Oncology','Radiation Therapy','Surgical Oncology','Pediatric Oncology'],
      opd_timings: 'Mon–Fri 08:00 AM – 12:00 PM',
      lat: 19.0046, lng: 72.8414 },
  ]);
  console.log('✓ Hospitals seeded');

  // ── Text indexes ────────────────────────────────────────────────
  await db.collection('accommodations').createIndex({ nearby_hospitals: 'text', name: 'text' });
  await db.collection('hospitals').createIndex({ name: 'text', departments: 'text' });
  console.log('✓ Indexes created');

  await mongoose.disconnect();
  console.log('\n✅ Seed complete! Run: node mockPatients.js');
}

seed().catch(err => { console.error(err); process.exit(1); });
