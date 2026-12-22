# HOSTELLER Repository Guide

## Commands

Install and run the two applications from their own directories.

```powershell
cd C:\Users\madhuvelaga\OneDrive\Desktop\hosteller\server
npm install
npm run dev
npm start
npm run seed
npm test

cd C:\Users\madhuvelaga\OneDrive\Desktop\hosteller\client
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

- The API is intended to run on `http://localhost:5000`; Vite uses `http://localhost:5173`.
- Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` before local runs. The server requires `MONGODB_URI` and `JWT_SECRET`; owner/admin and Gmail settings are defined by the README.
- Run the backend integration suite only against a development MongoDB database:
  ```powershell
  cd server
  npm test
  ```
- Run one test file:
  ```powershell
  cd server
  node --test tests/auth.test.js
  ```
- Run tests matching a Node test name:
  ```powershell
  cd server
  node --test --test-name-pattern="hostel listings" tests/auth.test.js
  ```
- The client has no test script. Verify client changes with `npm run lint` and `npm run build`.

## Architecture

This is a two-process full-stack JavaScript application:

- `client/` is a React 19 + Vite SPA. `src/App.jsx` owns route composition and role-specific protected routes. `src/context/AuthContext.jsx` restores and manages the session.
- `server/` is an Express 5 REST API. `server.js` starts the process after `connectDatabase()`; `app.js` constructs middleware and mounts route modules under `/api`.
- MongoDB access uses Mongoose. Models are in `server/models/`, request validation in `server/validators/`, route handlers in `server/controllers/`, and API errors in `server/utils/AppError.js`.
- The API groups endpoints by domain: `/api/auth`, `/api/hostels`, `/api/student`, `/api/owner`, and `/api/admin`.
- `server/tests/auth.test.js` is a Supertest integration suite that uses the configured MongoDB database and cleans up temporary users, OTP records, and hostels.

## Request and UI conventions

- Express route modules should compose `requireAuthentication` and `authorizeRoles(...)`; owner listing routes also use `requireApprovedOwner`. Public routes must explicitly enforce approved, active owners/listings.
- Controllers throw `AppError` for expected HTTP failures. The final error middleware in `server/app.js` maps Mongoose validation, cast, duplicate-key, and `statusCode` errors to JSON responses with `{ success, message }`.
- Successful JSON responses use `{ success: true, data: ... }` and pagination is returned inside `data.pagination`.
- Validate untrusted request bodies in `server/validators/` before constructing Mongoose data. Keep public, owner, and admin search/query validation server-side; do not rely on model enums alone.
- Use `serializeUser` and `serializeHostel` for API responses rather than exposing Mongoose documents or password fields.
- Password hashes use bcrypt and are excluded from normal queries with `select: false`. OTP verification records are temporary and use test-only OTP helpers outside real SMTP delivery.
- Public hostel listings are visible only when the owner is approved and active and the hostel is approved and active. Creating or editing an owner listing returns it to `PENDING` for admin review.
- The client sends bearer JWTs through the Axios interceptor in `client/src/services/api.js`. The token is stored in `sessionStorage` under `hosteller.token`, and `AuthContext` verifies `/auth/me` on restoration.
- Client role access uses `ProtectedRoute` plus server-side authorization middleware. Role values are `STUDENT`, `HOSTEL_OWNER`, and `ADMIN`.
- React routing is centralized in `client/src/App.jsx`; dashboard paths and role redirects are shared through `client/src/utils/navigation.js`.
- Tailwind CSS 4 is enabled through the Vite plugin; the SPA primarily uses component and page CSS in `src/App.css` and `src/index.css` rather than a separate UI library.
