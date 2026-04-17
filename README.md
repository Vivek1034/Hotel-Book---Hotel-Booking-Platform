# Hotel Book - Full Stack Hotel Booking Platform

This project contains a complete starter implementation of Hotel Book with:
- Frontend: React + Vite + Bootstrap + Axios + React Router + Stripe Elements
- Backend: Node.js + Express + MongoDB (Mongoose) + JWT + Stripe

## 1. Project Structure

```bash
Hotel Book - Hotel Booking Platform/
  backend/
    app.js
    server.js
    config/
    controllers/
    middleware/
    models/
    routes/
    scripts/
    tests/
  frontend/
    src/
      components/
      context/
      hooks/
      pages/
      services/
      test/
```

## 2. Backend Implementation

### Step 1: Setup Express + MongoDB
- `backend/server.js` handles bootstrapping and DB connection.
- `backend/app.js` contains Express app setup (good for testing).
- `backend/config/db.js` connects to MongoDB.

### Step 2: Models
- User: name, email, password, role
- Hotel: name, location, description, amenities, images, rating
- Room: hotelId, roomNumber, price, maxGuests, amenities, unavailableDates
- Booking: userId, roomId, hotelId, checkInDate, checkOutDate, totalPrice, paymentStatus

### Step 3: JWT Authentication and Authorization
- Register/login endpoints issue JWT tokens.
- `protect` middleware verifies JWT.
- `adminOnly` middleware protects admin routes.

### Step 4: Core APIs
- Hotels and rooms browsing with filters.
- Date-based availability checks.
- Booking creation with double-booking prevention.
- Dynamic total price calculation.
- Admin booking stats and management.

## 3. Frontend Implementation

### Pages
- Home Page (search + featured hotels)
- Hotel Details Page
- Booking Page (Stripe checkout)
- Login/Register
- User Dashboard (booking history + cancellation)
- Admin Dashboard (manage hotels/rooms/bookings)

### Performance
- Lazy loading via `React.lazy` + `Suspense`
- Protected routes for user/admin pages
- Axios interceptor for JWT token injection
- Loading spinners and basic empty/error states

## 4. API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### Hotels
- `GET /api/hotels`
- `GET /api/hotels/:id`
- `POST /api/hotels` (admin)
- `PUT /api/hotels/:id` (admin)
- `DELETE /api/hotels/:id` (admin)

### Rooms
- `GET /api/rooms`
- `GET /api/rooms/:id`
- `POST /api/rooms` (admin)
- `PUT /api/rooms/:id` (admin)
- `DELETE /api/rooms/:id` (admin)

### Bookings
- `POST /api/bookings`
- `POST /api/bookings/:bookingId/confirm-payment`
- `POST /api/bookings/:bookingId/cancel`
- `GET /api/bookings/user/:id`
- `GET /api/bookings/admin/all` (admin)
- `GET /api/bookings/admin/stats` (admin)
- `PATCH /api/bookings/:id/status` (admin)

### Uploads
- `POST /api/uploads/image` (admin, multipart/form-data with `image`)

## 5. Environment Variables

### Backend `.env`
Copy from `backend/.env.example` and set:
- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `STRIPE_SECRET_KEY`
- `PAYMENT_CURRENCY` (default: `inr`)
- `FRONTEND_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

### Frontend `.env`
Copy from `frontend/.env.example` and set:
- `VITE_API_URL`
- `VITE_STRIPE_PUBLISHABLE_KEY`

## 6. Run Locally

### Backend
```bash
cd backend
npm install
npm run dev
```

### Seed Demo Data
```bash
cd backend
npm run seed
```

This creates:
- Admin user: `admin@hotelbook.com` / `Admin@123`
- Demo user: `user@hotelbook.com` / `User@123`
- Sample hotels and rooms

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Backend runs at `http://localhost:5000` and frontend runs at `http://localhost:5173`.

## 7. Stripe Test Mode

Use Stripe test card in checkout:
- Card number: `4242 4242 4242 4242`
- Any future date, any CVC, any ZIP

## 8. Security Hardening Included

Backend now includes:
- Helmet secure headers
- API rate limiting via `express-rate-limit`
- JSON body size cap

Configured in `backend/app.js`.

## 9. Testing Guide

### Backend tests (Jest + Supertest)
```bash
cd backend
npm test
```

### Frontend tests (Jest + React Testing Library)
```bash
cd frontend
npm test
```

## 10. CI Workflow

GitHub Actions workflow is available at `.github/workflows/ci.yml` and runs on every push and pull request:
- Backend job: install + backend tests
- Frontend job: install + frontend tests + production build
- Concurrency control cancels superseded runs on the same branch
- npm dependency caching is enabled for backend and frontend jobs
- Frontend `dist` build output is uploaded as a workflow artifact

## 11. Deployment Guide (Beginner Friendly)

### Option A: Backend on Render + Frontend on Vercel
1. Push project to GitHub.
2. Deploy backend folder to Render as a Web Service.
3. Add backend environment variables in Render dashboard.
4. Set backend `FRONTEND_URL` to your Vercel domain.
5. Deploy frontend folder to Vercel.
6. Add frontend env vars:
   - `VITE_API_URL` = Render backend URL + `/api`
   - `VITE_STRIPE_PUBLISHABLE_KEY`

### Option B: VPS
1. Build frontend with `npm run build`.
2. Serve frontend build with Nginx.
3. Run backend with PM2.
4. Use MongoDB Atlas for production DB.
5. Enable HTTPS via reverse proxy.

## 12. Phase 2 Completed

Implemented:
- Seed script with demo accounts and sample data
- Admin add/edit/delete for hotels and rooms
- User booking cancellation
- Stripe refund on paid booking cancellation
- Admin cancel/refund controls

## 13. Phase 3 Completed

Implemented:
- Cloudinary image upload endpoint and admin upload flow
- Cloudinary image cleanup on hotel delete and on image replacement during hotel updates
- Rollback strategy: if image cleanup fails after hotel update, DB changes are reverted and API returns 502
- Backend hardening with Helmet and rate limiting
- Backend automated tests (Jest + Supertest)
- Frontend automated tests (Jest + React Testing Library)
- CI workflow for backend/frontend tests and frontend build on every push
