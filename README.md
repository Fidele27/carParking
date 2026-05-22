# PSSMS - Parking Space Sales Management System

Complete full-stack web application for managing parking space sales built with MERN stack (MongoDB, Express.js, React.js, Node.js).

## Project Structure

```
├── backend-project/          # Node.js + Express.js + MongoDB backend
│   ├── src/
│   │   ├── controllers/      # Request handlers
│   │   ├── models/           # MongoDB schemas
│   │   ├── routes/           # API routes
│   │   ├── middlewares/      # JWT authentication middleware
│   │   ├── config/           # Database configuration
│   │   └── server.js         # Entry point
│   ├── package.json
│   └── .env
│
└── frontend-project/         # React.js + Tailwind CSS frontend
    ├── src/
    │   ├── components/       # Reusable components
    │   ├── pages/            # Page components
    │   ├── services/         # API service (Axios)
    │   ├── context/          # Auth context
    │   ├── App.js
    │   └── index.js
    ├── package.json
    └── tailwind.config.js
```

## Features

### Backend
- ✅ RESTful API with Express.js
- ✅ MongoDB database with Mongoose ODM
- ✅ JWT token-based authentication
- ✅ Session-based authentication (backward compatibility)
- ✅ Password encryption with bcrypt
- ✅ Full CRUD operations for all entities
- ✅ Automatic parking fee calculation (500 RWF/hour)
- ✅ Daily payment reports
- ✅ CORS enabled

### Frontend
- ✅ Responsive design with Tailwind CSS
- ✅ React Router for navigation
- ✅ Context API for state management
- ✅ Axios for API calls with interceptors
- ✅ JWT token storage in localStorage
- ✅ Protected routes
- ✅ Real-time dashboard statistics
- ✅ Form validation
- ✅ Print-friendly reports

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running locally or remote)
- npm or yarn

### Backend Setup

1. Navigate to backend folder:
```bash
cd backend-project
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/PSSMS
SESSION_SECRET=pssms_super_secret_key_2025
JWT_SECRET=pssms_jwt_secret_key_2025_very_secure
JWT_EXPIRE=7d
NODE_ENV=development
```

4. Start the server:
```bash
npm run dev
```

Backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend folder:
```bash
cd frontend-project
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm start
```

Frontend will run on `http://localhost:3000`

## Database Schema

### User
- username (String, unique, required)
- password (String, hashed, required)
- email (String, optional)

### Car
- plateNumber (String, unique, required)
- driverName (String, required)
- phoneNumber (String, required)

### ParkingSlot
- slotNumber (String, unique, required)
- slotStatus (Enum: 'available', 'occupied')

### ParkingRecord
- car (ObjectId ref Car)
- parkingSlot (ObjectId ref ParkingSlot)
- entryTime (Date)
- exitTime (Date)
- duration (Number, auto-calculated in hours)

### Payment
- parkingRecord (ObjectId ref ParkingRecord)
- amountPaid (Number)
- paymentDate (Date)

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user (returns JWT token)
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/reset-password` - Reset password

### Cars (Protected)
- `POST /api/cars` - Create car
- `GET /api/cars` - Get all cars
- `GET /api/cars/:id` - Get car by ID
- `PUT /api/cars/:id` - Update car
- `DELETE /api/cars/:id` - Delete car

### Parking Slots (Protected)
- `POST /api/parking-slots` - Create slot
- `GET /api/parking-slots` - Get all slots
- `GET /api/parking-slots/:id` - Get slot by ID
- `PUT /api/parking-slots/:id` - Update slot
- `DELETE /api/parking-slots/:id` - Delete slot

### Parking Records (Protected)
- `POST /api/parking-records` - Create record
- `GET /api/parking-records` - Get all records
- `GET /api/parking-records/:id` - Get record by ID
- `PUT /api/parking-records/:id` - Update record (set exit time)
- `DELETE /api/parking-records/:id` - Delete record

### Payments (Protected)
- `POST /api/payments` - Create payment
- `GET /api/payments` - Get all payments
- `GET /api/payments/:id` - Get payment by ID
- `PUT /api/payments/:id` - Update payment
- `DELETE /api/payments/:id` - Delete payment
- `GET /api/payments/reports/daily?date=YYYY-MM-DD` - Get daily report

## Authentication

All endpoints except authentication routes require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Parking Fee Calculation

- Rate: **500 RWF per hour**
- Minimum charge: **1 hour** (even if duration is less)
- Duration is automatically calculated when exit time is set
- Amount is auto-calculated based on duration

## Technologies Used

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT (jsonwebtoken)
- bcryptjs
- express-session
- cors
- dotenv

### Frontend
- React.js 18
- React Router DOM
- Axios
- Tailwind CSS
- Context API

## Default Test User

After starting the backend, register a new user through the frontend or use the API:

```bash
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123456",
  "email": "admin@pssms.com"
}
```

## License

This project was created for educational purposes as part of the National Practical Examination for Technical Secondary Schools (TSS) - Software Development Track.

## Author

Created for TVET Certificate V examination - School Year 2024-2025
