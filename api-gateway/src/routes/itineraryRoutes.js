const express = require('express');
const router = express.Router();
const qrcode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { Itinerary, FastPass, AuditLog } = require('../models/Itinerary');
const User = require('../models/User');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

/* ── GET /api/itineraries ── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    const query = { userId: req.user._id };
    if (status) query.status = status;

    const [itineraries, total] = await Promise.all([
      Itinerary.find(query)
        .sort({ appointmentDate: -1 })
        .limit(+limit)
        .skip((+page - 1) * +limit),
      Itinerary.countDocuments(query),
    ]);

    res.json({ itineraries, total, page: +page, limit: +limit });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch itineraries' });
  }
});

/* ── POST /api/itineraries ── */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      fromVillage, toHospital, appointmentDate, appointmentTime,
      patientsCount, specialNeeds, transportId, accommodationId,
      transport, accommodation, doctor, department, totalCost,
    } = req.body;

    if (!fromVillage || !toHospital || !appointmentDate) {
      return res.status(400).json({ message: 'fromVillage, toHospital, and appointmentDate are required' });
    }

    // Build itinerary doc
    const itinerary = await Itinerary.create({
      userId: req.user._id,
      fromVillage,
      toHospital,
      hospitalName: toHospital,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      patientsCount: patientsCount || 1,
      specialNeeds,
      doctor,
      department,
      transport: transport || { name: `Option #${transportId}`, type: 'train', fare: 0 },
      accommodation: accommodation || { name: `Stay #${accommodationId}`, type: 'dharamshala', pricePerNight: 0 },
      totalCost: totalCost || 0,
      status: 'active',
    });

    // Generate Fast Pass token
    const token = `HC-${uuidv4().toUpperCase().replace(/-/g, '').slice(0, 20)}`;
    const expiresAt = new Date(appointmentDate);
    expiresAt.setDate(expiresAt.getDate() + 1); // valid until day after appointment

    const payload = JSON.stringify({
      token,
      itineraryId: itinerary._id,
      userId: req.user._id,
      hospital: toHospital,
      patient: `${req.user.firstName} ${req.user.lastName}`,
      appointmentDate,
      issuedAt: new Date().toISOString(),
    });

    // QR data URL
    const qrDataUrl = await qrcode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      width: 300,
      color: { dark: '#000000', light: '#ffffff' },
    });

    const fastPass = await FastPass.create({
      userId: req.user._id,
      itineraryId: itinerary._id,
      token,
      hospitalName: toHospital,
      patientName: `${req.user.firstName} ${req.user.lastName}`,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      doctor,
      department,
      status: 'valid',
      expiresAt,
    });

    // Link fast pass to itinerary
    itinerary.fastPassId = fastPass._id;
    await itinerary.save();

    // Audit
    await AuditLog.create({
      userId: req.user._id,
      action: 'ITINERARY_CREATED',
      resource: 'Itinerary',
      resourceId: itinerary._id.toString(),
      ipAddress: req.ip,
    });

    res.status(201).json({
      itinerary,
      fastPass: { ...fastPass.toObject(), qrDataUrl },
    });
  } catch (err) {
    console.error('Create itinerary error:', err);
    res.status(500).json({ message: 'Failed to create itinerary' });
  }
});

/* ── GET /api/itineraries/:id ── */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const itinerary = await Itinerary.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('fastPassId');

    if (!itinerary) return res.status(404).json({ message: 'Itinerary not found' });
    res.json({ itinerary });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch itinerary' });
  }
});

/* ── PATCH /api/itineraries/:id/status ── */
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'active', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const itinerary = await Itinerary.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status },
      { new: true }
    );
    if (!itinerary) return res.status(404).json({ message: 'Itinerary not found' });
    res.json({ itinerary });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update status' });
  }
});

/* ── GET /api/fastpass ── All user's fast passes ── */
router.get('/fastpass/all', authMiddleware, async (req, res) => {
  try {
    const passes = await FastPass.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ passes });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch fast passes' });
  }
});

/* ── POST /api/fastpass/verify ── Hospital scanner endpoint ── */
router.post('/fastpass/verify', authMiddleware, requireRole(['admin', 'doctor']), async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required' });

    const fastPass = await FastPass.findOne({ token }).populate('itineraryId');
    if (!fastPass) return res.status(404).json({ valid: false, message: 'Invalid token' });

    if (fastPass.status !== 'valid') {
      return res.json({ valid: false, message: `Token is ${fastPass.status}` });
    }
    if (new Date() > fastPass.expiresAt) {
      fastPass.status = 'expired';
      await fastPass.save();
      return res.json({ valid: false, message: 'Token has expired' });
    }

    // Mark as used (single-use)
    fastPass.status = 'used';
    fastPass.usedAt = new Date();
    fastPass.usedByScannerId = req.user._id.toString();
    await fastPass.save();

    await AuditLog.create({
      userId: fastPass.userId,
      action: 'FASTPASS_SCANNED',
      resource: 'FastPass',
      resourceId: fastPass._id.toString(),
      ipAddress: req.ip,
      metadata: { scannedBy: req.user._id },
    });

    res.json({
      valid: true,
      message: 'Token verified successfully',
      patient: {
        name: fastPass.patientName,
        hospital: fastPass.hospitalName,
        department: fastPass.department,
        doctor: fastPass.doctor,
        appointmentDate: fastPass.appointmentDate,
        appointmentTime: fastPass.appointmentTime,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Verification failed' });
  }
});

module.exports = router;
