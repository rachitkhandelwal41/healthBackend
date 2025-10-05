const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDoctors,
  getDoctorsByDepartment,
  getDoctor,
  bookAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
  getDashboardStats
} = require('../controllers/patient.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

// Apply auth and patient authorization to all routes
router.use(protect);
router.use(authorize('patient'));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Department routes
router.get('/departments', getDepartments);

// Doctor routes
router.get('/doctors', getDoctors);
router.get('/doctors/department/:departmentId', getDoctorsByDepartment);
router.get('/doctors/:id', getDoctor);

// Appointment routes
router.post('/appointments', bookAppointment);
router.get('/appointments', getAppointments);
router.get('/appointments/:id', getAppointment);
router.delete('/appointments/:id', cancelAppointment);

module.exports = router;