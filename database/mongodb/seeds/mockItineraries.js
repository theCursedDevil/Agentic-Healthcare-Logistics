/**
 * Seed script — sample itineraries for demo user.
 * Run AFTER mockPatients.js (requires demo user to exist).
 * Usage: node mockItineraries.js
 */
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/healthcare';

const ITINERARIES = [
  {
    fromVillage:     'Malegaon',
    toHospital:      'AIIMS Mumbai',
    hospitalName:    'AIIMS Mumbai',
    appointmentDate: new Date('2024-06-15'),
    appointmentTime: '10:30',
    doctor:          'Dr. Priya Sharma',
    department:      'Cardiology',
    patientsCount:   1,
    status:          'active',
    transport: {
      name:      'Tapovan Express (12134)',
      type:      'train',
      fare:      185,
      departure: '06:05 AM',
      duration:  '5h 40m',
      verified:  true,
    },
    accommodation: {
      name:          'Sai Seva Ashram',
      type:          'Dharamshala',
      distance:      '0.4 km',
      pricePerNight: 0,
      verified:      true,
    },
    totalCost: 185,
    agentLogs: [
      { agent: 'triage',        message: 'Severity: moderate → Cardiology' },
      { agent: 'travel',        message: 'Tapovan Express selected — ₹185' },
      { agent: 'scam_detector', message: 'Fare within 5% of standard rate' },
      { agent: 'accommodation', message: 'Sai Seva Ashram — free, 0.4km away' },
      { agent: 'security',      message: 'Fast Pass HC-A1B2C3D4E5 issued' },
    ],
  },
  {
    fromVillage:     'Dhule',
    toHospital:      'KEM Hospital',
    hospitalName:    'KEM Hospital',
    appointmentDate: new Date('2024-04-10'),
    appointmentTime: '09:00',
    doctor:          'Dr. Rahul Mehta',
    department:      'Orthopedics',
    patientsCount:   2,
    status:          'completed',
    transport: {
      name:      'MSRTC Semi-Luxury',
      type:      'bus',
      fare:      440,
      departure: '07:00 AM',
      duration:  '6h 30m',
      verified:  true,
    },
    accommodation: {
      name:          'Hospital Guest House',
      type:          'Guest House',
      distance:      '0.1 km',
      pricePerNight: 350,
      verified:      true,
    },
    totalCost: 790,
  },
  {
    fromVillage:     'Nandurbar',
    toHospital:      'Tata Memorial Hospital',
    hospitalName:    'Tata Memorial Hospital',
    appointmentDate: new Date('2024-07-22'),
    appointmentTime: '08:30',
    doctor:          'Dr. Sunita Patil',
    department:      'Oncology',
    patientsCount:   1,
    status:          'pending',
    transport: {
      name:      'Nandurbar Express (11095)',
      type:      'train',
      fare:      210,
      departure: '07:00 AM',
      duration:  '6h 30m',
      verified:  true,
    },
    accommodation: {
      name:          'Seva Mandir Trust Shelter',
      type:          'NGO Shelter',
      distance:      '0.5 km',
      pricePerNight: 0,
      verified:      true,
    },
    totalCost: 210,
  },
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const db = mongoose.connection.db;

  // Find demo user
  const demoUser = await db.collection('users').findOne({ email: 'demo@healthcare.in' });
  if (!demoUser) {
    console.error('Demo user not found — run mockPatients.js first');
    process.exit(1);
  }

  await db.collection('itineraries').deleteMany({ userId: demoUser._id });

  const docs = ITINERARIES.map(it => ({
    ...it,
    userId:    demoUser._id,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const result = await db.collection('itineraries').insertMany(docs);
  console.log(`✓ ${result.insertedCount} itineraries seeded for ${demoUser.firstName} ${demoUser.lastName}`);

  // Create fast pass for active itinerary
  const { v4: uuidv4 } = require('uuid');
  const activeItin = await db.collection('itineraries').findOne({ userId: demoUser._id, status: 'active' });
  if (activeItin) {
    await db.collection('fastpasses').deleteMany({ userId: demoUser._id });
    await db.collection('fastpasses').insertOne({
      userId:          demoUser._id,
      itineraryId:     activeItin._id,
      token:           'HC-' + Date.now().toString(16).toUpperCase(),
      hospitalName:    activeItin.hospitalName,
      patientName:     `${demoUser.firstName} ${demoUser.lastName}`,
      appointmentDate: activeItin.appointmentDate,
      appointmentTime: activeItin.appointmentTime,
      doctor:          activeItin.doctor,
      department:      activeItin.department,
      status:          'valid',
      expiresAt:       new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt:       new Date(),
      updatedAt:       new Date(),
    });
    console.log('✓ Fast Pass seeded for active itinerary');
  }

  await mongoose.disconnect();
  console.log('\n✅ Itinerary seed complete');
}

seed().catch(err => { console.error(err); process.exit(1); });
