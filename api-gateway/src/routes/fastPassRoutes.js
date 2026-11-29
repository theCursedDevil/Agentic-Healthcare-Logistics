const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const qrcode = require('qrcode');
const { FastPass, Itinerary, AuditLog } = require('../models/Itinerary');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { verifyFastPassHandler, issueFastPassForItinerary } = require('./itineraryRoutes');

const IN_PROGRESS_TRIP_STATUSES = ['pending', 'active'];

const isTripInProgress = (itinerary) =>
  Boolean(itinerary && IN_PROGRESS_TRIP_STATUSES.includes(itinerary.status));

const serializePass = (passDoc, tripStatus = null) => {
  const obj = typeof passDoc.toObject === 'function' ? passDoc.toObject() : { ...passDoc };
  if (obj.itineraryId && typeof obj.itineraryId === 'object' && obj.itineraryId._id) {
    tripStatus = tripStatus ?? obj.itineraryId.status ?? null;
    obj.itineraryId = obj.itineraryId._id;
  }
  return { ...obj, tripStatus };
};

/* ── GET /api/fastpass ── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const patientName = `${req.user.firstName} ${req.user.lastName}`;
    const passes = await FastPass.find({ userId: req.user._id })
      .populate('itineraryId')
      .sort({ createdAt: -1 })
      .limit(10);

    const activeItineraries = await Itinerary.find({
      userId: req.user._id,
      status: { $in: IN_PROGRESS_TRIP_STATUSES },
    });

    const regeneratedByItinerary = new Map();
    const serialized = [];

    for (const p of passes) {
      const itin = p.itineraryId && typeof p.itineraryId === 'object' && p.itineraryId._id
        ? p.itineraryId
        : null;
      const tripStatus = itin?.status || null;

      // Revoke passes whose itinerary was completed or cancelled
      if (p.status === 'valid' && itin && ['completed', 'cancelled'].includes(itin.status)) {
        p.status = 'revoked';
        await p.save();
        serialized.push(serializePass(p, tripStatus));
        continue;
      }

      // Auto-regenerate if pass expired while trip is still in progress
      const isExpired = (p.status === 'valid' && p.expiresAt <= now) || p.status === 'expired';
      if (isExpired && isTripInProgress(itin)) {
        if (p.status === 'valid') {
          p.status = 'expired';
          await p.save();
        }
        const itinKey = itin._id.toString();
        const isCurrentPass = !itin.fastPassId || itin.fastPassId.toString() === p._id.toString();
        if (isCurrentPass && !regeneratedByItinerary.has(itinKey)) {
          const { fastPass: fresh } = await issueFastPassForItinerary({
            itinerary: itin,
            patientName,
            userId: req.user._id,
            req,
          });
          await AuditLog.create({
            userId: req.user._id,
            action: 'FASTPASS_REGENERATED',
            resource: 'FastPass',
            resourceId: fresh._id.toString(),
            ipAddress: req.ip,
            metadata: { previousFastPassId: p._id.toString(), itineraryId: itinKey },
          });
          regeneratedByItinerary.set(itinKey, fresh);
          serialized.push(serializePass(fresh, itin.status));
        }
        continue;
      }

      if (p.status === 'valid' && p.expiresAt <= now) {
        p.status = 'expired';
        await p.save();
      }
      serialized.push(serializePass(p, tripStatus));
    }

    // Also regenerate if an active/pending itinerary lost its FastPass (e.g., MongoDB TTL cleanup)
    for (const itin of activeItineraries) {
      const itinKey = itin._id.toString();
      const hasValidPass = serialized.some(
        (s) => s.itineraryId?.toString() === itinKey && s.status === 'valid'
      );
      if (!hasValidPass && !regeneratedByItinerary.has(itinKey)) {
        const { fastPass: fresh } = await issueFastPassForItinerary({
          itinerary: itin,
          patientName,
          userId: req.user._id,
          req,
        });
        await AuditLog.create({
          userId: req.user._id,
          action: 'FASTPASS_REGENERATED',
          resource: 'FastPass',
          resourceId: fresh._id.toString(),
          ipAddress: req.ip,
          metadata: { itineraryId: itinKey, reason: 'missing_or_ttl_expired' },
        });
        serialized.unshift(serializePass(fresh, itin.status));
      }
    }

    res.json({ passes: serialized });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch fast passes' });
  }
});

/* ── POST /api/fastpass/:id/regenerate ── Regenerate expired pass for in-progress trip ── */
router.post('/:id/regenerate', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid Fast Pass ID' });
    }
    const existing = await FastPass.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Fast Pass not found' });

    const itinerary = await Itinerary.findOne({ _id: existing.itineraryId, userId: req.user._id });
    if (!isTripInProgress(itinerary)) {
      return res.status(400).json({
        message: 'Fast Pass can only be regenerated for active or pending trips',
      });
    }

    if (existing.status === 'valid') {
      existing.status = 'expired';
      await existing.save();
    }

    const patientName = `${req.user.firstName} ${req.user.lastName}`;
    const { fastPass, qrDataUrl } = await issueFastPassForItinerary({
      itinerary,
      patientName,
      userId: req.user._id,
      req,
    });

    await AuditLog.create({
      userId: req.user._id,
      action: 'FASTPASS_REGENERATED',
      resource: 'FastPass',
      resourceId: fastPass._id.toString(),
      ipAddress: req.ip,
      metadata: { previousFastPassId: existing._id.toString(), itineraryId: itinerary._id.toString() },
    });

    res.json({
      fastPass: { ...fastPass.toObject(), tripStatus: itinerary.status, qrDataUrl },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to regenerate fast pass' });
  }
});

/* ── POST /api/fastpass/verify ── */
router.post('/verify', authMiddleware, requireRole(['admin', 'doctor']), verifyFastPassHandler);

/* ── GET /api/fastpass/:id/qr ── Returns QR as data URL ── */
router.get('/:id/qr', authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid Fast Pass ID' });
    }
    const fastPass = await FastPass.findOne({ _id: req.params.id, userId: req.user._id });
    if (!fastPass) return res.status(404).json({ message: 'Fast Pass not found' });

    const payload = JSON.stringify({
      token: fastPass.token,
      signature: fastPass.signature || null,
      itineraryId: fastPass.itineraryId,
      hospital: fastPass.hospitalName,
      patient: fastPass.patientName,
      appointmentDate: fastPass.appointmentDate,
      issuedAt: fastPass.createdAt,
    });

    const qrDataUrl = await qrcode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      width: 300,
      color: { dark: '#000000', light: '#ffffff' },
    });

    res.json({ qrDataUrl, token: fastPass.token, status: fastPass.status });
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate QR code' });
  }
});

module.exports = router;
