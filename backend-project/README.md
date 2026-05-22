# PSSMS Backend - Parking Space Sales Management System

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file with the following variables:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/PSSMS
SESSION_SECRET=pssms_super_secret_key_2025
JWT_SECRET=pssms_jwt_secret_key_2025_very_secure
JWT_EXPIRE=7d
NODE_ENV=development
```

3. Make sure MongoDB is running on your system

4. Start the server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user
- POST `/api/auth/logout` - Logout user
- GET `/api/auth/me` - Get current user
- POST `/api/auth/reset-password` - Reset password

### Cars
- POST `/api/cars` - Create car
- GET `/api/cars` - Get all cars
- GET `/api/cars/:id` - Get car by ID
- PUT `/api/cars/:id` - Update car
- DELETE `/api/cars/:id` - Delete car

### Parking Slots
- POST `/api/parking-slots` - Create slot
- GET `/api/parking-slots` - Get all slots
- GET `/api/parking-slots/:id` - Get slot by ID
- PUT `/api/parking-slots/:id` - Update slot
- DELETE `/api/parking-slots/:id` - Delete slot

### Parking Records
- POST `/api/parking-records` - Create record
- GET `/api/parking-records` - Get all records
- GET `/api/parking-records/:id` - Get record by ID
- PUT `/api/parking-records/:id` - Update record
- DELETE `/api/parking-records/:id` - Delete record

### Payments
- POST `/api/payments` - Create payment
- GET `/api/payments` - Get all payments
- GET `/api/payments/:id` - Get payment by ID
- PUT `/api/payments/:id` - Update payment
- DELETE `/api/payments/:id` - Delete payment
- GET `/api/payments/reports/daily?date=YYYY-MM-DD` - Get daily report

## Authentication

All endpoints except `/api/auth/register`, `/api/auth/login`, and `/api/auth/reset-password` require authentication.

Include JWT token in Authorization header:
```
Authorization: Bearer <your_token>
```
