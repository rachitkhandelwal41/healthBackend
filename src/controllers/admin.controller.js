const Department = require('../models/Department');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

// ============ DEPARTMENT MANAGEMENT ============

// @desc    Create department
// @route   POST /api/admin/departments
// @access  Private/Admin
const createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;

    const department = await Department.create({
      name,
      description
    });

    res.status(201).json(department);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Department already exists' });
    } else {
      res.status(500).json({ message: error.message });
    }
  }
};

// @desc    Get all departments
// @route   GET /api/admin/departments
// @access  Private/Admin
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().populate('doctors');
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update department
// @route   PUT /api/admin/departments/:id
// @access  Private/Admin
const updateDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    department.name = req.body.name || department.name;
    department.description = req.body.description || department.description;
    department.isActive = req.body.isActive !== undefined ? req.body.isActive : department.isActive;

    const updatedDepartment = await department.save();
    res.json(updatedDepartment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete department
// @route   DELETE /api/admin/departments/:id
// @access  Private/Admin
const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Check if there are doctors in this department
    const doctorsCount = await User.countDocuments({ department: req.params.id, role: 'doctor' });
    
    if (doctorsCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete department with active doctors. Please reassign or remove doctors first.' 
      });
    }

    await department.deleteOne();
    res.json({ message: 'Department removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ DOCTOR MANAGEMENT ============

// @desc    Add doctor
// @route   POST /api/admin/doctors
// @access  Private/Admin
const addDoctor = async (req, res) => {
  try {
    const { name, email, password, phone, specialization, department, experience, availability } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Verify department exists
    const dept = await Department.findById(department);
    if (!dept) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const doctor = await User.create({
      name,
      email,
      password,
      phone,
      role: 'doctor',
      specialization,
      department,
      experience,
      availability: availability || []
    });

    res.status(201).json({
      _id: doctor._id,
      name: doctor.name,
      email: doctor.email,
      phone: doctor.phone,
      specialization: doctor.specialization,
      department: doctor.department,
      experience: doctor.experience
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all doctors
// @route   GET /api/admin/doctors
// @access  Private/Admin
const getDoctors = async (req, res) => {
  try {
    const doctors = await User.find({ role: 'doctor' }).populate('department');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update doctor
// @route   PUT /api/admin/doctors/:id
// @access  Private/Admin
const updateDoctor = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    doctor.name = req.body.name || doctor.name;
    doctor.phone = req.body.phone || doctor.phone;
    doctor.specialization = req.body.specialization || doctor.specialization;
    doctor.experience = req.body.experience || doctor.experience;
    doctor.isActive = req.body.isActive !== undefined ? req.body.isActive : doctor.isActive;

    if (req.body.department) {
      const dept = await Department.findById(req.body.department);
      if (!dept) {
        return res.status(404).json({ message: 'Department not found' });
      }
      doctor.department = req.body.department;
    }

    if (req.body.availability) {
      doctor.availability = req.body.availability;
    }

    const updatedDoctor = await doctor.save();
    res.json(updatedDoctor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete doctor
// @route   DELETE /api/admin/doctors/:id
// @access  Private/Admin
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id);

    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Check for pending appointments
    const pendingAppointments = await Appointment.countDocuments({
      doctor: req.params.id,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (pendingAppointments > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete doctor with pending appointments. Please complete or cancel them first.' 
      });
    }

    await doctor.deleteOne();
    res.json({ message: 'Doctor removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ APPOINTMENT MANAGEMENT ============

// @desc    Get all appointments
// @route   GET /api/admin/appointments
// @access  Private/Admin
const getAllAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('patient', 'name email phone')
      .populate('doctor', 'name specialization')
      .populate('department', 'name')
      .sort({ date: -1 });
    
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
  try {
    const totalPatients = await User.countDocuments({ role: 'patient' });
    const totalDoctors = await User.countDocuments({ role: 'doctor' });
    const totalDepartments = await Department.countDocuments();
    const totalAppointments = await Appointment.countDocuments();
    const pendingAppointments = await Appointment.countDocuments({ status: 'pending' });
    const confirmedAppointments = await Appointment.countDocuments({ status: 'confirmed' });

    res.json({
      totalPatients,
      totalDoctors,
      totalDepartments,
      totalAppointments,
      pendingAppointments,
      confirmedAppointments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};