# Backend API Rules and Architecture

## Architecture Overview
- **Backend**: Node.js with Express
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT-based (token in Authorization header)
- **Main Entities**: Department, User (Doctor/Patient/Admin), Appointment
- **API Structure**: RESTful, routes grouped by resource and role

## API Endpoints and Returns

### Department Management (Admin)
- `POST /api/admin/departments`  
  - **Body**: `{ name: string, description: string }`
  - **Returns**: 
    - `201 Created`: `{ _id, name, description, ... }`
    - `400 Bad Request`: `{ message: 'Department already exists' }`
    - `500 Internal Server Error`: `{ message }`
- `GET /api/admin/departments`  
  - **Returns**: 
    - `200 OK`: `[{ _id, name, description, doctors: [User], ... }]`
    - `500 Internal Server Error`: `{ message }`
- `PUT /api/admin/departments/:id`  
  - **Body**: `{ name?: string, description?: string, isActive?: boolean }`
  - **Returns**: 
    - `200 OK`: `{ _id, name, description, isActive, ... }`
    - `404 Not Found`: `{ message: 'Department not found' }`
    - `500 Internal Server Error`: `{ message }`
- `DELETE /api/admin/departments/:id`  
  - **Returns**: 
    - `200 OK`: `{ message: 'Department removed' }`
    - `404 Not Found`: `{ message: 'Department not found' }`
    - `400 Bad Request`: `{ message: 'Cannot delete department with active doctors. Please reassign or remove doctors first.' }`
    - `500 Internal Server Error`: `{ message }`

### Doctor Management (Admin)
- `POST /api/admin/doctors`  
  - **Body**: `{ name: string, email: string, password: string, phone: string, specialization: string, department: ObjectId, experience: number, availability?: array }`
  - **Returns**: 
    - `201 Created`: `{ _id, name, email, phone, specialization, department, experience }`
    - `400 Bad Request`: `{ message: 'Email already registered' }`
    - `404 Not Found`: `{ message: 'Department not found' }`
    - `500 Internal Server Error`: `{ message }`
- `GET /api/admin/doctors`  
  - **Returns**: 
    - `200 OK`: `[{ _id, name, email, phone, specialization, department: { _id, name }, experience, ... }]`
    - `500 Internal Server Error`: `{ message }`
- `PUT /api/admin/doctors/:id`  
  - **Body**: `{ name?: string, phone?: string, specialization?: string, experience?: number, isActive?: boolean, department?: ObjectId, availability?: array }`
  - **Returns**: 
    - `200 OK`: `{ _id, name, ... }`
    - `404 Not Found`: `{ message: 'Doctor not found' }` or `{ message: 'Department not found' }`
    - `500 Internal Server Error`: `{ message }`
- `DELETE /api/admin/doctors/:id`  
  - **Returns**: 
    - `200 OK`: `{ message: 'Doctor removed' }`
    - `404 Not Found`: `{ message: 'Doctor not found' }`
    - `400 Bad Request`: `{ message: 'Cannot delete doctor with pending appointments. Please complete or cancel them first.' }`
    - `500 Internal Server Error`: `{ message }`

### Appointment Management (Admin)
- `GET /api/admin/appointments`  
  - **Returns**: 
    - `200 OK`: `[{ _id, patient: { _id, name, email, phone }, doctor: { _id, name, specialization }, department: { _id, name }, date, status, ... }]`
    - `500 Internal Server Error`: `{ message }`

### Dashboard (Admin)
- `GET /api/admin/dashboard`  
  - **Returns**: 
    - `200 OK`: `{ totalPatients: number, totalDoctors: number, totalDepartments: number, totalAppointments: number, pendingAppointments: number, confirmedAppointments: number }`
    - `500 Internal Server Error`: `{ message }`

---

## Authentication APIs

### Register
- `POST /api/auth/register`
  - **Body**: `{ name: string, email: string, password: string, phone: string, role?: 'patient'|'doctor'|'admin' }`
  - **Returns**:
    - `201 Created`: `{ _id, name, email, role, phone, token }`
    - `400 Bad Request`: `{ message: 'User already exists' }` or `{ message: 'Invalid user data' }`
    - `500 Internal Server Error`: `{ message }`

### Login
- `POST /api/auth/login`
  - **Body**: `{ email: string, password: string }`
  - **Returns**:
    - `200 OK`: `{ _id, name, email, role, phone, token }`
    - `401 Unauthorized`: `{ message: 'Invalid email or password' }` or `{ message: 'Your account has been deactivated' }`
    - `500 Internal Server Error`: `{ message }`

### Get Profile
- `GET /api/auth/profile` (auth required)
  - **Returns**: `{ _id, name, email, role, phone, department?, specialization?, experience?, ... }`

### Update Profile
- `PUT /api/auth/profile` (auth required)
  - **Body**: `{ name?: string, phone?: string, password?: string }`
  - **Returns**: `{ _id, name, email, role, phone }` or error

---

## Patient APIs

All routes require JWT auth and patient role.

### Dashboard
- `GET /api/patient/dashboard`
  - **Returns**: `{ totalAppointments, pendingAppointments, confirmedAppointments, completedAppointments, upcomingAppointments }`

### Departments
- `GET /api/patient/departments`
  - **Returns**: `[{ _id, name, description, isActive }]`

### Doctors
- `GET /api/patient/doctors`
  - **Returns**: `[{ _id, name, email, phone, specialization, department, experience, availability, isActive }]`
- `GET /api/patient/doctors/department/:departmentId`
  - **Returns**: `[{ ...doctor fields... }]`
- `GET /api/patient/doctors/:id`
  - **Returns**: `{ ...doctor fields... }` or `404 Not Found`

### Appointments
- `POST /api/patient/appointments`
  - **Body**: `{ doctor: ObjectId, department: ObjectId, date: Date, time: string, reason: string }`
  - **Returns**:
    - `201 Created`: `{ _id, patient, doctor, department, date, time, reason, status, ... }`
    - `400 Bad Request`: `{ message: 'This time slot is already booked' }` or `{ message: 'Duplicate appointment detected' }`
    - `404 Not Found`: `{ message: 'Doctor not found or inactive' }` or `{ message: 'Department not found' }`
    - `500 Internal Server Error`: `{ message }`
- `GET /api/patient/appointments`
  - **Returns**: `[{ _id, doctor, department, date, time, status, reason, ... }]`
- `GET /api/patient/appointments/:id`
  - **Returns**: `{ ...appointment fields... }` or `404 Not Found`
- `DELETE /api/patient/appointments/:id`
  - **Returns**: `{ message: 'Appointment cancelled successfully', appointment }` or error

---

## Doctor APIs

All routes require JWT auth and doctor role.

### Dashboard
- `GET /api/doctor/dashboard`
  - **Returns**: `{ totalAppointments, pendingAppointments, confirmedAppointments, completedAppointments, todaysAppointments }`

### Profile
- `GET /api/doctor/profile`
  - **Returns**: `{ _id, name, email, phone, specialization, department, experience, availability, isActive }`
- `PUT /api/doctor/availability`
  - **Body**: `{ availability: [{ day: string, startTime: string, endTime: string }] }`
  - **Returns**: Updated doctor object

### Appointments
- `GET /api/doctor/appointments`
  - **Query**: `status?: string, date?: string`
  - **Returns**: `[{ _id, patient, department, date, time, status, reason, notes, ... }]`
- `GET /api/doctor/appointments/:id`
  - **Returns**: `{ ...appointment fields... }` or `404 Not Found`
- `PUT /api/doctor/appointments/:id`
  - **Body**: `{ status?: string, notes?: string }`
  - **Returns**: Updated appointment object or error

---

## Middleware

### Auth Middleware (`protect`)
- Checks for JWT in `Authorization: Bearer <token>` header
- Sets `req.user` if valid, else returns `401 Not authorized`
- Rejects deactivated users

### Role Middleware (`authorize(...roles)`)
- Checks if `req.user.role` is in allowed roles
- Returns `403` if not authorized

---

## Notes
- All error responses: `{ message: string }`
- All IDs are MongoDB ObjectIds
- Populated fields (e.g., `doctor`, `department`) return nested objects
- For POST/PUT, required fields are listed; optional fields are marked with `?`

---

# Usage
- Use this file as a reference for API integration in the frontend.
- Place your cursor on an endpoint above for quick info on request/response structure.
- For more details, see backend controller files in `src/controllers/`.
