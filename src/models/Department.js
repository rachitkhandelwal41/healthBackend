const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a department name'],
    unique: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please add a description']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for doctors in this department
departmentSchema.virtual('doctors', {
  ref: 'User',
  localField: '_id',
  foreignField: 'department',
  match: { role: 'doctor' }
});

module.exports = mongoose.model('Department', departmentSchema);