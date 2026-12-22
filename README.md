# HOSTELLER
### Find Your Stay. Feel at Home.

HOSTELLER is a MERN stack web application that helps students find hostels and allows hostel owners to manage their properties. Administrators verify owners and approve hostel listings before they become publicly visible.

## Features

**Student**
- Register and login with email OTP verification.
- Search hostels by city, rent, type, food, and amenities.
- View hostel details, photos, location, and contact information.
- Add hostels to favourites and update profile.

**Hostel Owner**
- Register and apply for approval.
- Create, edit, and delete hostel listings after approval.
- Track application and listing approval status.

**Administrator**
- Approve or reject hostel owners.
- Approve, reject, activate, or deactivate hostel listings.
- Manage users and view dashboard statistics.

## Technologies Used

- **Frontend:** React, Vite, Tailwind CSS, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication:** JWT, bcryptjs
- **Email:** Nodemailer, Gmail SMTP
- **Testing:** Node.js Test Runner, Supertest

## Project Structure

```text
HOSTELLER/
├── client/              # React frontend
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
│
├── server/              # Express backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── tests/
│
└── README.md
```

## How It Works

1. Students and owners register using email OTP verification.
2. Administrators review and approve hostel owners.
3. Approved owners add their hostel details.
4. Administrators review and approve hostel listings.
5. Students can search approved hostels and save favourites.

## Authentication and Security

- JWT-based authentication.
- Passwords are protected using bcrypt hashing.
- Role-based access for students, owners, and administrators.
- Email OTP verification during registration.
- Backend validation and protected API routes.

## Main API Routes

| Module | Base URL |
|---|---|
| Authentication | `/api/auth` |
| Public Hostels | `/api/hostels` |
| Student | `/api/student` |
| Owner | `/api/owner` |
| Administrator | `/api/admin` |

Protected APIs require a JWT token in the Authorization header.

## Setup Instructions

**1. Install dependencies**

```powershell
cd server
npm install

cd ..\client
npm install
```

**2. Configure environment variables**

Create `server/.env` using `server/.env.example`.

Add your MongoDB connection string, JWT secret, administrator credentials, and Gmail SMTP settings.

**3. Create administrator account**

```powershell
cd server
npm run seed
```

**4. Start backend**

```powershell
cd server
npm run dev
```

**5. Start frontend in another terminal**

```powershell
cd client
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

## Testing

Run backend tests:

```powershell
cd server
npm test
```

Build frontend:

```powershell
cd client
npm run build
```

## Known Limitations

- Hostel images currently use image URLs instead of file uploads.
- Online booking and payment features are not implemented.
- Some improvements are needed for session handling and favourite synchronization.

## Code0 Development Activity
Code0 was used to inspect the HOSTELLER codebase and analyze its architecture.

The analysis covered:
- Frontend entry points, React routing, and authentication context.
- Backend entry points, API groups, and controller organization.
- MongoDB models and relationships.
- JWT authentication and role-based authorization.
- Student, owner, and administrator workflows.
- Email OTP verification.
- Missing connections, data-integrity concerns, and architectural improvements.
Activity outcome: Architecture analysis and issue identification. No application source files were modified during this analysis.

Further Code0 development activities should be documented only after they have actually been performed and verified.
## Future Improvements

- Hostel image uploads.
- Online booking and payment.
- Room availability management.
- Improved session handling and application performance.