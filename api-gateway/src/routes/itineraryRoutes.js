const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const axios = require('axios');
const qrcode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { Itinerary, FastPass, AuditLog } = require('../models/Itinerary');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { internalHeaders } = require('../middleware/utils');

const SECURITY_SERVICE_URL = process.env.SECURITY_SERVICE_URL || 'http://localhost:4000';

/* ── Shared FastPass issuer helper ── */
async function issueFastPassForItinerary({ itinerary, patientName, userId, req }) {
  const appointmentDate = itinerary.appointmentDate instanceof Date
    ? itinerary.appointmentDate.toISOString().slice(0, 10)
    : String(itinerary.appointmentDate || '').slice(0, 10);
  const toHospital = itinerary.toHospital || itinerary.hospitalName;

  let token = `HC-${uuidv4().toUpperCase().replace(/-/g, '').slice(0, 20)}`;
  const minExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const apptExpiry = new Date(itinerary.appointmentDate);
  apptExpiry.setDate(apptExpiry.getDate() + 1);
  let expiresAt = apptExpiry > minExpiry ? apptExpiry : minExpiry;
  let signature = null;
  let signedPayloadJson = null;
  let issuedAtIso = new Date().toISOString();

  try {
    const secRes = await axios.post(`${SECURITY_SERVICE_URL}/token/issue`, {
      patientId: userId.toString(),
      patientName,
      hospitalName: toHospital,
      itineraryId: itinerary._id.toString(),
      appointmentDate,
      appointmentTime: itinerary.appointmentTime || '',
    }, { timeout: 5000, headers: internalHeaders(req) });
    if (secRes.data?.token) {
      token = secRes.data.token;
      signature = secRes.data.signature;
      signedPayloadJson = secRes.data.payloadString || JSON.stringify(secRes.data.payload);
      if (secRes.data.issuedAt) issuedAtIso = secRes.data.issuedAt;
      if (secRes.data.expiresAt) expiresAt = new Date(secRes.data.expiresAt);
    }
  } catch (err) {
    console.warn('Security service unavailable during token issue, using unsigned fallback:', err.message);
  }

  const qrPayload = JSON.stringify({
    token,
    signature,
    itineraryId: itinerary._id,
    hospital: toHospital,
    patient: patientName,
    appointmentDate,
    issuedAt: issuedAtIso,
  });

  const qrDataUrl = await qrcode.toDataURL(qrPayload, {
    errorCorrectionLevel: 'H',
    width: 300,
    color: { dark: '#000000', light: '#ffffff' },
  });

  const fastPass = await FastPass.create({
    userId,
    itineraryId: itinerary._id,
    token,
    signature,
    signedPayloadJson,
    hospitalName: toHospital,
    patientName,
    appointmentDate: new Date(itinerary.appointmentDate),
    appointmentTime: itinerary.appointmentTime,
    doctor: itinerary.doctor,
    department: itinerary.department,
    status: 'valid',
    expiresAt,
  });

  itinerary.fastPassId = fastPass._id;
  await itinerary.save();

  return { fastPass, qrDataUrl };
}

/* ── Shared FastPass verifier helper ── */
async function verifyFastPassHandler(req, res) {
  try {
    let { token } = req.body || {};
    if (!token) return res.status(400).json({ message: 'Token is required' });

    // Accept either raw token string or JSON QR payload
    let scannedSignature = null;
    if (typeof token === 'string' && token.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(token);
        token = parsed.token;
        scannedSignature = parsed.signature || null;
      } catch {
        return res.status(400).json({ valid: false, message: 'Malformed QR payload' });
      }
    }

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

    // Verify RSA signature via security-service when signed
    const signatureToCheck = scannedSignature || fastPass.signature;
    if (signatureToCheck && fastPass.signedPayloadJson) {
      try {
        const secRes = await axios.post(
          `${SECURITY_SERVICE_URL}/token/validate`,
          { payload: fastPass.signedPayloadJson, signature: signatureToCheck },
          { timeout: 5000, headers: internalHeaders(req) }
        );
        if (!secRes.data?.valid) {
          return res.status(403).json({
            valid: false,
            message: `Signature verification failed: ${secRes.data?.reason || 'INVALID_SIGNATURE'}`,
          });
        }
      } catch (err) {
        console.warn('Security service validation failed:', err.message);
        return res.status(503).json({ valid: false, message: 'Security verification service unavailable' });
      }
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
}

/* ── GET /api/itineraries ── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status } = req.query;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const page  = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const query = { userId: req.user._id };
    if (status) query.status = status;

    const [itineraries, total] = await Promise.all([
      Itinerary.find(query)
        .sort({ appointmentDate: -1 })
        .limit(limit)
        .skip((page - 1) * limit),
      Itinerary.countDocuments(query),
    ]);

    res.json({ itineraries, total, page, limit });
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

    const parsedDate = new Date(appointmentDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid appointmentDate' });
    }

    const normalizedTransport = transport && typeof transport === 'object'
      ? {
          name: transport.name || `Option #${transportId || 1}`,
          type: ['train', 'bus', 'auto', 'combo'].includes(transport.type) ? transport.type : 'train',
          fare: Number(transport.fare) || 0,
          departure: transport.departure,
          duration: transport.duration,
          verified: !transport.scamWarning,
        }
      : { name: `Option #${transportId || 1}`, type: 'train', fare: 0 };

    const normalizedAccom = accommodation && typeof accommodation === 'object'
      ? {
          name: accommodation.name || `Stay #${accommodationId || 1}`,
          type: accommodation.type || 'Dharamshala',
          distance: accommodation.distance,
          pricePerNight: Number(accommodation.pricePerNight ?? accommodation.price) || 0,
          verified: Boolean(accommodation.verified ?? true),
        }
      : { name: `Stay #${accommodationId || 1}`, type: 'Dharamshala', pricePerNight: 0 };

    const computedCost = totalCost !== undefined
      ? Number(totalCost)
      : (normalizedTransport.fare + normalizedAccom.pricePerNight);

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
      transport: normalizedTransport,
      accommodation: normalizedAccom,
      totalCost: computedCost,
      status: 'active',
    });

    const patientName = `${req.user.firstName} ${req.user.lastName}`;
    const { fastPass, qrDataUrl } = await issueFastPassForItinerary({
      itinerary,
      patientName,
      userId: req.user._id,
      req,
    });

    await AuditLog.create({
      userId: req.user._id,
      action: 'ITINERARY_CREATED',
      resource: 'Itinerary',
      resourceId: itinerary._id.toString(),
      ipAddress: req.ip,
    });

    res.status(201).json({
      itinerary,
      fastPass: { ...fastPass.toObject(), tripStatus: itinerary.status, qrDataUrl },
    });
  } catch (err) {
    console.error('Create itinerary error:', err);
    res.status(500).json({ message: 'Failed to create itinerary' });
  }
});

/* ── GET /api/itineraries/:id ── */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid itinerary ID' });
    }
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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid itinerary ID' });
    }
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

    if ((status === 'cancelled' || status === 'completed')) {
      const revokeRes = await FastPass.updateMany(
        { itineraryId: itinerary._id, status: 'valid' },
        { status: 'revoked' }
      );
      if (itinerary.fastPassId || revokeRes.modifiedCount > 0) {
        await AuditLog.create({
          userId: req.user._id,
          action: 'FASTPASS_REVOKED',
          resource: 'FastPass',
          resourceId: (itinerary.fastPassId || itinerary._id).toString(),
          ipAddress: req.ip,
          metadata: { itineraryId: itinerary._id.toString(), reason: status },
        });
      }
    }

    res.json({ itinerary });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update status' });
  }
});

/* ── DELETE /api/itineraries ── Clear finished history (or all with ?scope=all) ── */
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const scope = req.query.scope === 'all' ? 'all' : 'history';
    const filter = scope === 'all'
      ? { userId: req.user._id }
      : { userId: req.user._id, status: { $in: ['completed', 'cancelled'] } };

    const matching = await Itinerary.find(filter).select('_id');
    const ids = matching.map(d => d._id);
    if (ids.length > 0) {
      await FastPass.deleteMany({ userId: req.user._id, itineraryId: { $in: ids } });
      await Itinerary.deleteMany({ _id: { $in: ids }, userId: req.user._id });
      await AuditLog.create({
        userId: req.user._id,
        action: 'ITINERARY_HISTORY_CLEARED',
        resource: 'Itinerary',
        ipAddress: req.ip,
        metadata: { scope, deletedCount: ids.length },
      });
    }
    res.json({ message: 'History cleared', deletedCount: ids.length });
  } catch (err) {
    res.status(500).json({ message: 'Failed to clear itinerary history' });
  }
});

/* ── DELETE /api/itineraries/:id ── Delete single itinerary and linked FastPass ── */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid itinerary ID' });
    }
    const itinerary = await Itinerary.findOne({ _id: req.params.id, userId: req.user._id });
    if (!itinerary) return res.status(404).json({ message: 'Itinerary not found' });

    await FastPass.deleteMany({ itineraryId: itinerary._id, userId: req.user._id });
    await Itinerary.deleteOne({ _id: itinerary._id, userId: req.user._id });

    await AuditLog.create({
      userId: req.user._id,
      action: 'ITINERARY_DELETED',
      resource: 'Itinerary',
      resourceId: itinerary._id.toString(),
      ipAddress: req.ip,
    });

    res.json({ message: 'Itinerary deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete itinerary' });
  }
});

/* ── GET /api/itineraries/fastpass/all ── */
router.get('/fastpass/all', authMiddleware, async (req, res) => {
  try {
    const passes = await FastPass.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ passes });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch fast passes' });
  }
});

/* ── POST /api/itineraries/fastpass/verify ── */
router.post('/fastpass/verify', authMiddleware, requireRole(['admin', 'doctor']), verifyFastPassHandler);

router.verifyFastPassHandler = verifyFastPassHandler;
router.issueFastPassForItinerary = issueFastPassForItinerary;
module.exports = router;
