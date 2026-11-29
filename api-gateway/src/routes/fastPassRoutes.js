const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const qrcode = require('qrcode');
const { FastPass } = require('../models/Itinerary');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { verifyFastPassHandler } = require('./itineraryRoutes');

/* ── GET /api/fastpass ── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const passes = await FastPass.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    // Auto-expire passes
    const now = new Date();
    const updated = passes.map(p => {
      if (p.status === 'valid' && p.expiresAt < now) {
        p.status = 'expired';
        p.save().catch(() => {});
      }
      return p;
    });

    res.json({ passes: updated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch fast passes' });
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
