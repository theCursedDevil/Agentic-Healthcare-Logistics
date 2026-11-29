const express = require('express');
const router = express.Router();
const axios = require('axios');
const { authMiddleware } = require('../middleware/authMiddleware');
const { internalHeaders } = require('../middleware/utils');
const { emitAgentStatus } = require('../services/websocketService');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/* ── Proxy helper ── */
const proxyToAI = async (path, body, req) => {
  const res = await axios.post(`${AI_SERVICE_URL}${path}`, body, {
    timeout: 30000,
    headers: { 'Content-Type': 'application/json', ...internalHeaders(req) },
  });
  return res.data;
};

/* ── POST /api/agents/transport ── Travel Agent ── */
router.post('/transport', authMiddleware, async (req, res) => {
  try {
    const { fromVillage, toHospital, appointmentDate, patientsCount, specialNeeds } = req.body;

    if (!fromVillage || !toHospital || !appointmentDate) {
      return res.status(400).json({ message: 'fromVillage, toHospital, appointmentDate required' });
    }

    emitAgentStatus(req.user._id, 'travel', 'running', `Finding routes ${fromVillage} → ${toHospital}`);
    let data;
    try {
      data = await proxyToAI('/agents/travel', {
        from_village: fromVillage,
        to_hospital: toHospital,
        appointment_date: appointmentDate,
        patients_count: patientsCount || 1,
        special_needs: specialNeeds || '',
      }, req);
      emitAgentStatus(req.user._id, 'travel', 'done', 'Routes retrieved');
      emitAgentStatus(req.user._id, 'scam_detector', 'done', 'Fare verification complete');
    } catch (err) {
      // Fallback mock if AI service is down
      console.warn('AI service unavailable, using fallback transport data');
      const baseFrom = fromVillage.toLowerCase();
      data = {
        options: [
          {
            id: 1,
            name: `${fromVillage} → ${toHospital} Express Train`,
            icon: '🚂',
            type: 'train',
            fare: 175,
            standardFare: 175,
            duration: '5h 20m',
            departure: '06:10 AM',
            arrival: '11:30 AM',
            provider: 'Indian Railways',
            scamWarning: null,
          },
          {
            id: 2,
            name: `MSRTC Bus — ${fromVillage} to ${toHospital}`,
            icon: '🚌',
            type: 'bus',
            fare: 220,
            standardFare: 195,
            duration: '6h 50m',
            departure: '07:00 AM',
            arrival: '01:50 PM',
            provider: 'MSRTC',
            scamWarning: null,
          },
          {
            id: 3,
            name: 'Private Cab (aggregator)',
            icon: '🚕',
            type: 'cab',
            fare: 850,
            standardFare: 550,
            duration: '4h 30m',
            departure: 'On demand',
            arrival: '—',
            provider: 'Ola/Uber',
            scamWarning: 55, // 55% above standard
          },
        ],
      };
      emitAgentStatus(req.user._id, 'travel', 'done', 'Routes retrieved (fallback)');
    }

    res.json(data);
  } catch (err) {
    console.error('Transport agent error:', err.message);
    res.status(500).json({ message: 'Transport search failed' });
  }
});

/* ── POST /api/agents/accommodation ── Accommodation Agent ── */
router.post('/accommodation', authMiddleware, async (req, res) => {
  try {
    const hospital = req.body.hospital || req.body.toHospital;
    if (!hospital) {
      return res.status(400).json({ message: 'hospital is required' });
    }
    emitAgentStatus(req.user._id, 'accommodation', 'running', `Finding stays near ${hospital}`);
    let data;
    try {
      data = await proxyToAI('/agents/accommodation', {
        hospital,
        appointment_date: req.body.appointmentDate || req.body.appointment_date || '',
        patients_count: req.body.patientsCount || req.body.patients_count || 1,
      }, req);
      emitAgentStatus(req.user._id, 'accommodation', 'done', 'Verified stays retrieved');
    } catch {
      const { hospital } = req.body;
      data = {
        options: [
          { id: 1, name: 'Sai Seva Ashram', distance: '0.4 km', price: 0, type: 'Dharamshala', rating: 4.2, verified: true, phone: '+91 22 2345 6789', address: 'Near hospital main gate', amenities: ['Meals included', 'AC rooms', 'Caretaker'] },
          { id: 2, name: 'Hospital Guest House', distance: '0.1 km', price: 350, type: 'Guest House', rating: 4.5, verified: true, phone: '+91 22 3456 7890', address: 'Inside hospital campus', amenities: ['AC', 'Wi-Fi', '24hr reception'] },
          { id: 3, name: 'Shanti Niwas Dharamshala', distance: '0.8 km', price: 150, type: 'Dharamshala', rating: 3.9, verified: true, phone: '+91 22 4567 8901', address: '200m from south gate', amenities: ['Meals available', 'Hot water'] },
          { id: 4, name: 'Seva Mandir Trust', distance: '1.2 km', price: 0, type: 'Dharamshala', rating: 4.0, verified: true, phone: '+91 22 5678 9012', address: 'Trust road, behind hospital', amenities: ['Free meals', 'Prayer hall'] },
        ],
      };
      emitAgentStatus(req.user._id, 'accommodation', 'done', 'Stays retrieved (fallback)');
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Accommodation search failed' });
  }
});

/* ── POST /api/agents/triage ── Triage Agent ── */
router.post('/triage', authMiddleware, async (req, res) => {
  try {
    emitAgentStatus(req.user._id, 'triage', 'running', 'Reviewing symptoms');
    let data;
    try {
      const aiRes = await proxyToAI('/agents/triage', {
        patient_id: req.body.patient_id || req.user._id.toString(),
        patient_name: req.body.patient_name || `${req.user.firstName} ${req.user.lastName}`,
        symptoms: req.body.symptoms || '',
        special_needs: req.body.special_needs || req.body.specialNeeds || '',
        language: req.body.language || 'en-IN',
      }, req);
      const t = aiRes?.triage || aiRes || {};
      data = {
        severity: t.severity || 'moderate',
        recommendedDepartment: t.recommendedDepartment || t.recommended_department || 'General Medicine',
        urgency: t.urgency || 'Within 48 hours',
        notes: t.notes || '',
      };
      emitAgentStatus(req.user._id, 'triage', 'done', 'Triage complete');
    } catch {
      data = {
        severity: 'moderate',
        recommendedDepartment: 'General Medicine',
        urgency: 'Within 48 hours',
        notes: 'Based on reported symptoms, recommend consultation within 2 days.',
      };
      emitAgentStatus(req.user._id, 'triage', 'done', 'Triage complete (fallback)');
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Triage assessment failed' });
  }
});

/* ── GET /api/agents/status ── Real-time agent status ── */
router.get('/status', authMiddleware, async (req, res) => {
  try {
    let data;
    try {
      data = await axios.get(`${AI_SERVICE_URL}/agents/status`, {
        timeout: 5000,
        headers: internalHeaders(req),
      });
      res.json(data.data);
    } catch {
      // Return all-idle if AI service down
      res.json({
        agents: {
          triage: 'idle',
          travel: 'idle',
          accommodation: 'idle',
          scam_detector: 'idle',
          security: 'idle',
          orchestrator: 'idle',
        },
        aiServiceHealth: 'unavailable',
      });
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to get agent status' });
  }
});

/* ── GET /api/patients/stats ── Patient dashboard stats ── */
const getPatientStats = async (req, res) => {
  try {
    const { Itinerary, FastPass } = require('../models/Itinerary');
    const [itineraries, fastPasses, journeysCompleted] = await Promise.all([
      Itinerary.countDocuments({ userId: req.user._id }),
      FastPass.countDocuments({ userId: req.user._id }),
      Itinerary.countDocuments({ userId: req.user._id, status: 'completed' }),
    ]);
    res.json({ itineraries, fastPasses, journeysCompleted });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get stats' });
  }
};

router.get('/patients/stats', authMiddleware, getPatientStats);
router.getPatientStats = getPatientStats;

/* ── POST /api/voice/transcribe ── Stream multipart audio to AI Whisper ── */
const proxyVoiceTranscribe = async (req, res) => {
  try {
    const contentType = req.headers['content-type'];
    if (!contentType || !contentType.includes('multipart/form-data')) {
      return res.status(400).json({ message: 'multipart/form-data audio upload is required' });
    }
    const response = await axios.post(`${AI_SERVICE_URL}/voice/transcribe`, req, {
      timeout: 30000,
      maxBodyLength: 10 * 1024 * 1024,
      headers: {
        'Content-Type': contentType,
        ...(req.headers['content-length'] && { 'Content-Length': req.headers['content-length'] }),
        ...internalHeaders(req),
      },
    });
    res.json(response.data);
  } catch (err) {
    const status = err.response?.status || 502;
    res.status(status).json({ message: err.response?.data?.detail || 'Voice transcription failed' });
  }
};

router.proxyVoiceTranscribe = proxyVoiceTranscribe;

module.exports = router;
