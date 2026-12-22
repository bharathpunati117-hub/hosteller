# HOSTELLER

**Find Your Stay. Feel at Home.**

HOSTELLER is a full-stack hostel discovery and management application for students, hostel owners, and administrators. Owner accounts and hostel listings are reviewed before they can be published. Public hostel results contain only active, approved listings.

## Features

- Separate student, hostel-owner, and administrator login flows.
- Student search by city, text, price range, hostel type, food, and amenities.
- Public hostel details include facilities, room prices, photos, map link, and owner contact details.
- Student favourites and profile editing.
- Owner application status, rejection feedback, and resubmission.
- Approved owners can create, edit, and delete their listings. New and edited listings require administrator approval.
- Admin tools for owner applications, hostel submissions, user accounts, listing activation, and platform statistics.
- JWT authentication, bcrypt password hashing, email OTP verification for student and owner registration, role authorization on protected API routes, and server-side validation.
- Responsive React interface. Listings are loaded from the API; no sample hostel records are hardcoded.

## Technology

- Client: React, Vite, React Router, Axios, Tailwind CSS, Lucide React.
- Server: Node.js, Express, Mongoose, MongoDB.
- Auth: JWT and bcryptjs.
- Tests: Node.js test runner and Supertest.

## Project layout

```text
client/
  src/
    components/    Shared navigation, cards, forms, and feedback
    context/       Session and authentication state
    pages/         Public pages and role-specific dashboards
    services/      API client
server/
  config/          MongoDB connection
  controllers/     API handlers
  middleware/      Authentication and role checks
  models/          User, Hostel, Favourite, and pending email-verification schemas
  routes/          Public and protected REST endpoints
  tests/           Database-backed integration tests
  utils/           Errors, tokens, query helpers, and serializers
  validators/      Request validation
```

## Setup

Requirements: Node.js 20.19+ and a MongoDB database. MongoDB Atlas Free is supported; a local MongoDB server can also be used.

1. Install dependencies:

   ```powershell
   cd server
   npm install
   cd ..\client
   npm install
   ```

2. Create `server/.env` from `server/.env.example`. Set `MONGODB_URI` to your database connection string and set `JWT_SECRET` to a random secret of at least 32 characters. Keep this file private; `.env` is ignored by Git.

   To generate a secret locally in PowerShell:

   ```powershell
   node -p "require('crypto').randomBytes(48).toString('base64url')"
   ```

   Add the generated value to `server/.env` as `JWT_SECRET=...`. Do not send database credentials or secrets in chat or commit them.

3. Configure an administrator account in `server/.env` with `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and a unique `ADMIN_PASSWORD` of at least 12 characters. Create it using the seed command:

   ```powershell
   cd server
   npm run seed
   ```

   The seed script creates an admin only when the email is unused; it does not reset existing accounts. Public registration never accepts the `ADMIN` role.

4. Configure Gmail email verification in `server/.env`: `EMAIL_USER` is the Gmail SMTP authentication account, `EMAIL_PASS` is a Google App Password (not your normal Gmail password), and `EMAIL_FROM` is the sender address. Set `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=587`. The recipient is always the email address submitted during registration. Never share or commit these values. Student and owner accounts are created only after the emailed six-digit code is verified.

5. Start the API and client in separate terminals:

   ```powershell
   cd server
   npm run dev
   ```

   ```powershell
   cd client
   npm run dev
   ```

   The API defaults to `http://localhost:5000`; Vite defaults to `http://localhost:5173`. Set `CLIENT_URL` in `server/.env` or `VITE_API_URL` in `client/.env` if you use different addresses.

## Database design

- **User**: name, unique normalized email, phone, bcrypt password hash, role, owner approval status/reason, active flag, timestamps. Password hashes are excluded from normal queries and API responses.
- **Hostel**: owner reference, description/location, hostel type, monthly rent, room options, beds, amenities, food availability, image URLs, approval status/reason, active flag, timestamps.
- **Favourite**: student and hostel references, timestamps, and a unique compound index to prevent duplicate favourites.

Indexes support email uniqueness, temporary OTP expiry, owner/status queries, hostel browsing, and favourites.

## API overview

Protected endpoints require `Authorization: Bearer <JWT>`. Role restrictions are enforced by the API, not only by the client.

### Authentication

- `POST /api/auth/register/student`
- `POST /api/auth/register/owner`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-email-otp`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Public hostels

- `GET /api/hostels` — pagination and search/filter query parameters: `page`, `limit`, `city`, `search`, `minRent`, `maxRent`, `hostelType`, `foodAvailable`, `amenities`.
- `GET /api/hostels/:id` — approved, active listing details only.

### Student

- `GET /api/student/dashboard`
- `GET /api/student/profile`, `PUT /api/student/profile`
- `GET /api/student/favourites`
- `POST /api/student/favourites/:hostelId`
- `DELETE /api/student/favourites/:hostelId`

### Hostel owner

- `GET /api/owner/dashboard`
- `GET /api/owner/application-status`
- `POST /api/owner/application/reapply`
- `GET /api/owner/hostels`, `POST /api/owner/hostels`
- `GET /api/owner/hostels/:id`, `PUT /api/owner/hostels/:id`, `DELETE /api/owner/hostels/:id`

Only approved owners can access listing management. Edits return listings to pending review.

### Administrator

- `GET /api/admin/dashboard`, `GET /api/admin/users`, `DELETE /api/admin/users/:id`
- `GET /api/admin/owners`, `GET /api/admin/owners/pending`, `GET /api/admin/owners/:id`
- `PATCH /api/admin/owners/:id/approve`, `PATCH /api/admin/owners/:id/reject`
- `GET /api/admin/hostels`, `GET /api/admin/hostels/pending`, `GET /api/admin/hostels/:id`
- `PATCH /api/admin/hostels/:id/approve`, `/reject`, `/deactivate`, `/activate`
- `DELETE /api/admin/hostels/:id`

List endpoints accept pagination and relevant status/search filters.

## Tests and checks

Run backend tests from `server`:

```powershell
npm test
```

The integration suite uses the configured MongoDB database, creates uniquely named temporary test accounts/listings, and removes them afterward. Run it against a development database, not production.

Build and lint the client:

```powershell
cd client
npm run build
npm run lint
```

## Images and other limitations

- Hostel photos are stored as publicly accessible HTTP(S) image URLs, as selected for this MVP. Binary image uploads and media-provider integration are not configured.
- The application supports discovery and contact; it does not process bookings or payments.
- Screenshots have not been captured.
- A production deployment should configure HTTPS, a narrowly scoped Atlas network allowlist, backups, rate limiting, and a managed image provider.

## Code0 activity record

No Code0-connected development activities were performed or independently verified in this implementation session. Do not claim Code0 prompts, changes, or screenshots that were not actually recorded. Add genuine activity evidence here if Code0 is used separately.

## Phase completion

- Phase 1: workspace inspection and architecture.
- Phase 2: React/Vite and Express setup.
- Phase 3: MongoDB connection, schemas, indexes, admin seed.
- Phase 4: authentication and role authorization.
- Phase 5: owner application approval workflow.
- Phase 6: hostel listing and approval workflow.
- Phase 7: student search, filters, profile, and favourites.
- Phase 8: public and role-specific responsive pages.
- Phase 9: integration tests, build, and dependency checks.
- Phase 10: setup and API documentation.
