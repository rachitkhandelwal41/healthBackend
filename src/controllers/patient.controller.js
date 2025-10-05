const Department = require('../models/Department');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

// @desc    Get all departments
// @route   GET /api/patient/departments
// @access  Private/Patient
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true });
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all doctors
// @route   GET /api/patient/doctors
// @access  Private/Patient
const getDoctors = async (req, res) => {
  try {
    const doctors = await User.find({ role: 'doctor', isActive: true })
      .populate('department')
      .select('-password');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get doctors by department
// @route   GET /api/patient/doctors/department/:departmentId
// @access  Private/Patient
const getDoctorsByDepartment = async (req, res) => {
  try {
    const doctors = await User.find({ 
      role: 'doctor', 
      department: req.params.departmentId,
      isActive: true 
    })
      .populate('department')
      .select('-password');
    
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single doctor
// @route   GET /api/patient/doctors/:id
// @access  Private/Patient
const getDoctor = async (req, res) => {
  try {
    const doctor = await User.findOne({ 
      _id: req.params.id, 
      role: 'doctor',
      isActive: true 
    })
      .populate('department')
      .select('-password');

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    res.json(doctor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Book appointment
// @route   POST /api/patient/appointments
// @access  Private/Patient
const bookAppointment = async (req, res) => {
  try {
    const { doctor, department, date, time, reason } = req.body;

    // Verify doctor exists and is active
    const doctorExists = await User.findOne({ 
      _id: doctor, 
      role: 'doctor',
      isActive: true 
    });

    if (!doctorExists) {
      return res.status(404).json({ message: 'Doctor not found or inactive' });
    }

    // Verify department exists
    const departmentExists = await Department.findById(department);
    if (!departmentExists) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Check if appointment slot is already taken
    const existingAppointment = await Appointment.findOne({
      doctor,
      date: new Date(date),
      time,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(400).json({ message: 'This time slot is already booked' });
    }

    // Create appointment
    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor,
      department,
      date,
      time,
      reason,
      status: 'pending'
    });

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization')
      .populate('department', 'name');

    res.status(201).json(populatedAppointment);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Duplicate appointment detected' });
    } else {
      res.status(500).json({ message: error.message });
    }
  }
};

// @desc    Get patient's appointments
// @route   GET /api/patient/appointments
// @access  Private/Patient
const getAppointments = async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = { patient: req.user._id };

    if (status) {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate('doctor', 'name specialization phone')
      .populate('department', 'name')
      .sort({ date: -1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single appointment
// @route   GET /api/patient/appointments/:id
// @access  Private/Patient
const getAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.user._id
    })
      .populate('doctor', 'name specialization phone')
      .populate('department', 'name');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel appointment
// @route   DELETE /api/patient/appointments/:id
// @access  Private/Patient
const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ message: 'Appointment already cancelled' });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ message: 'Cannot cancel completed appointment' });
    }

    appointment.status = 'cancelled';
    appointment.cancelledBy = 'patient';
    appointment.cancelReason = req.body.reason || 'Cancelled by patient';

    await appointment.save();

    res.json({ message: 'Appointment cancelled successfully', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/patient/dashboard
// @access  Private/Patient
const getDashboardStats = async (req, res) => {
  try {
    const totalAppointments = await Appointment.countDocuments({ patient: req.user._id });
    const pendingAppointments = await Appointment.countDocuments({ 
      patient: req.user._id, 
      status: 'pending' 
    });
    const confirmedAppointments = await Appointment.countDocuments({ 
      patient: req.user._id, 
      status: 'confirmed' 
    });
    const completedAppointments = await Appointment.countDocuments({ 
      patient: req.user._id, 
      status: 'completed' 
    });

    // Upcoming appointments
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingAppointments = await Appointment.countDocuments({
      patient: req.user._id,
      date: { $gte: today },
      status: { $in: ['pending', 'confirmed'] }
    });

    res.json({
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      upcomingAppointments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDepartments,
  getDoctors,
  getDoctorsByDepartment,
  getDoctor,
  bookAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
  getDashboardStats
};