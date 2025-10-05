const express = require('express');
const router = express.Router();
const {
  getAppointments,
  getAppointment,
  updateAppointmentStatus,
  getProfile,
  updateAvailability,
  getDashboardStats
} = require('../controllers/doctor.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

// Apply auth and doctor authorization to all routes
router.use(protect);
router.use(authorize('doctor'));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Profile routes
router.get('/profile', getProfile);
router.put('/availability', updateAvailability);

// Appointment routes
router.get('/appointments', getAppointments);
router.get('/appointments/:id', getAppointment);
router.put('/appointments/:id', updateAppointmentStatus);

module.exports = router;