const express = require('express');
const router = express.Router();
const {
  createDepartment,
  getDepartments,
  updateDepartment,
  deleteDepartment,
  addDoctor,
  getDoctors,
  updateDoctor,
  deleteDoctor,
  getAllAppointments,
  getDashboardStats
} = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

// Apply auth and admin authorization to all routes
router.use(protect);
router.use(authorize('admin'));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Department routes
router.route('/departments')
  .post(createDepartment)
  .get(getDepartments);

router.route('/departments/:id')
  .put(updateDepartment)
  .delete(deleteDepartment);

// Doctor routes
router.route('/doctors')
  .post(addDoctor)
  .get(getDoctors);

router.route('/doctors/:id')
  .put(updateDoctor)
  .delete(deleteDoctor);

// Appointment routes
router.get('/appointments', getAllAppointments);

module.exports = router;