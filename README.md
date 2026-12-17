# RoomOnRent

**Find your perfect room, without brokerage.**

RoomOnRent is a responsive MERN rental platform for people searching for a room and owners listing one. It pairs an accessible, light/dark React experience with a modular Express/MongoDB API, secure cookie-based sessions, booking workflows, persistent notifications, and an AI-assisted search that only recommends real available listings.

## Features

- Search active listings by city, locality, property text, rent, room type, furnishing, food, sharing, bathrooms, and availability; sort by newest or price.
- Debounced location/property suggestions, keyboard navigation, and recent searches.
- Email/password sign-up and sign-in; optional phone OTP sign-in, email verification, password reset, and password change.
- One user account supports both renting and listing. Room ownership, tenant identity, admin checks, and booking permissions are enforced by the API.
- Create and manage listings through a multi-step form; upload and reorder up to eight room images.
- Send a dated room request, follow its status, and accept or decline owner requests. Database indexes prevent duplicate active tenant/room requests and multiple accepted requests for the same room.
- Save favourites, report a listing, receive persisted notifications, and see authenticated Socket.IO notifications in real time.
- Request room recommendations in English, Hindi, or Hinglish. A configured OpenAI-compatible provider extracts preferences; with no AI key, a deterministic local parser still searches the same real listings. The model never receives database access or executes queries.
- Admin-only overview, account-role management, and listing-report moderation.
- Responsive layouts, persistent light/dark mode, skeleton/loading states, empty/error states, toast messages, and reduced-motion support.

## Screenshots

Capture the home, search, listing-detail, dashboard, and dark-mode screens after configuring and starting the app. No screenshots are checked in yet.

## Technology

- **Client:** React 18, JavaScript/JSX, Vite, React Router, Context API, Axios, Bootstrap 5, React Bootstrap-compatible styling, Lucide React, Socket.IO client.
- **Server:** Node.js, Express, MongoDB, Mongoose, Socket.IO, JWT, bcrypt, Zod, Helmet, CORS, rate limiting, Multer.
- **Optional providers:** Cloudinary for listing images, SMTP for email, Twilio for SMS, and an OpenAI-compatible chat-completions API for multilingual preference extraction.

## Architecture

```text
client/
  src/components/    Shared navigation, search, listing cards, guards, and states
  src/context/       Auth, theme, and toast providers
  src/hooks/         Authenticated real-time notification client
  src/pages/         Home, search, details, auth, dashboard, owner, AI, and admin
  src/services/      Credentialed API client and refresh handling
server/
  config/            MongoDB connection
  controllers/       Auth, rooms, bookings, notifications, recommendations, admin
  middleware/        Authentication, admin authorization, validation, errors
  models/            User, Room, Booking, Notification, Favourite, Report
  routes/            Versionable /api route composition and rate limits
  services/          Email, SMS, uploads, and notification delivery
  sockets/           Reserved for socket extensions; authenticated rooms are wired in server.js
  test/              API and database-model tests
```

The client sends credentials to `/api`. The API authorizes the current user from a signed access cookie (or a bearer access token for non-browser clients); user IDs and listing owners are never accepted as authorization input. Refresh tokens are rotated and their hashes are stored on the user record. Room images are kept in Cloudinary, not the application filesystem. Notifications are persisted before socket delivery.

## Prerequisites

- Node.js 20 or newer and npm.
- MongoDB 6+ (local Community Server or a MongoDB Atlas cluster).
- Optional credentials for SMTP, Twilio, Cloudinary, and the AI provider.

## Local setup

1. Install the workspace dependencies:

   ```sh
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, two independent random JWT secrets, and the allowed frontend origin. Copy `client/.env.example` to `client/.env` if the API is not at `http://localhost:5000/api`.

3. Configure MongoDB and at least 32 random characters for each signing secret. For a production deployment behind HTTPS, set `COOKIE_SECURE=true`; if the client and API are on different sites, set `COOKIE_SAME_SITE=none` as well. Keep the cookie same-site setting at `lax` when both deployments share a registrable domain.

4. Start the frontend and API together:

   ```sh
   npm run dev
   ```

   The Vite client is available at `http://localhost:5173`; the API listens on `http://localhost:5000`. Check `GET /api/health`.

5. Run checks:

   ```sh
   npm test
   npm run build
   ```

## Environment variables

| Variable | Service | Purpose |
|---|---|---|
| `PORT` | Server | API port (default `5000`) |
| `CLIENT_URL` | Server | Comma-separated allowed browser origins |
| `MONGODB_URI` | Server | MongoDB connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Server | Independent JWT signing secrets |
| `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` | Server | Session lifetimes |
| `COOKIE_SECURE`, `COOKIE_SAME_SITE` | Server | HTTPS and cross-site cookie policy |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Server | Required to upload listing images |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Server | Email verification and password-reset delivery |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | Server | Phone OTP delivery |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` | Server | Optional multilingual preference extraction |
| `VITE_API_URL` | Client | API base URL (default `http://localhost:5000/api`) |

Provider credentials stay on the server. Missing SMS, email, or image-upload configuration is reported instead of pretending a message or image was sent. Without an AI key, the assistant clearly identifies its built-in search fallback.

## API overview

All routes are prefixed with `/api`.

| Area | Routes |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/phone/start`, `/auth/phone/verify`, `/auth/email/verify`, `/auth/email/resend`, `/auth/password/forgot`, `/auth/password/reset`, `/auth/refresh`, `/auth/logout`; `GET /auth/me`; `PATCH /auth/profile`, `/auth/password` |
| Listings | `GET /rooms`, `/rooms/suggestions`, `/rooms/:id`, `/rooms/mine`; `POST /rooms`, `/rooms/:id/favourite`, `/rooms/:id/report`, `/uploads/images`, `/uploads/avatar`; `PATCH /rooms/:id`; `DELETE /rooms/:id`; `GET /favourites` |
| Bookings | `POST /rooms/:roomId/bookings`; `GET /bookings/mine`, `/bookings/owner`; `PATCH /bookings/:id`; `POST /bookings/:id/cancel` |
| Notifications | `GET /notifications`; `PATCH /notifications/:id/read`, `/notifications/read-all` |
| Assistant | `POST /assistant/recommend` |
| Admin | `GET /admin/overview`, `/admin/users`, `/admin/reports`; `PATCH /admin/users/:id/role`, `/admin/reports/:id` |

Search supports `q`, `city`, `locality`, `roomType`, `furnishing`, `food`, `genderPreference`, `sharing`, `minRent`, `maxRent`, `minBathrooms`, `availableFrom`, `amenities`, `sort`, `page`, and `limit`. Sort values are `relevance`, `recent`, `price-low`, and `price-high`; results are paginated.

## Email, SMS, image, and AI integrations

- **Email:** configure SMTP to deliver verification and password-reset links. Registration succeeds without SMTP but reports `emailVerificationSent: false`; configure SMTP before expecting verification messages. Password reset returns a configuration error until SMTP is available.
- **Phone OTP:** OTPs are generated server-side, hashed at rest, expire after five minutes, and allow at most five attempts. A Twilio account and verified sender are required.
- **Room images:** JPG, PNG, and WebP uploads are limited to 8 MB each and eight images per listing. Configure Cloudinary before uploading.
- **Recommendations:** the server sends only the conversation text to the configured chat-completions endpoint. It validates extracted values against allowlisted filters and constructs the MongoDB query itself. Without a provider key, only a limited deterministic preference parser is available; actual results still come from active MongoDB rooms.
- **Real-time delivery:** the Socket.IO server authenticates with the access cookie and only joins the authenticated user to their private notification room. MongoDB remains the source of truth if a client disconnects.

## Admin access

New accounts receive the ordinary `user` role. There is no public admin signup or client-side role override. Provision the first administrator directly in MongoDB using a trusted operator account, then manage roles from the protected admin dashboard. Example Mongo shell command (replace the email):

```javascript
db.users.updateOne({ email: "operator@example.com" }, { $set: { role: "admin" } })
```

## Deployment

Deploy the client and server as separate services or serve the built `client/dist` directory from a configured static host. Set the client API URL, server `CLIENT_URL`, MongoDB URI, independent JWT secrets, HTTPS cookie settings, and provider credentials in the hosting platform's secret manager. Use a MongoDB replica set for production availability and backups. Create a least-privilege database user, restrict CORS to real frontend origins, configure Cloudinary transformations and limits, and use monitored SMTP/SMS provider accounts. Never put private credentials in `VITE_*` variables or commit `.env` files.

## Security and operational notes

- `helmet`, CORS allowlists, request rate limits, bounded JSON/file sizes, Zod input validation, Mongoose schema validation, and centralized error handling are enabled.
- Room writes are owner-scoped; booking actions are tenant/owner-scoped; admin endpoints verify the server-side user role.
- Active booking uniqueness and accepted-room uniqueness are enforced by MongoDB indexes, including when concurrent requests race.
- Use a reverse proxy with HTTPS and correctly configured trusted proxy settings in deployment. Configure production alerting and backups for MongoDB and the configured upload/email/SMS providers.
- Email addresses and phone numbers are personal data. Apply your retention, privacy notice, consent, and incident-response policies before collecting real users' information.

## Current scope

The codebase implements the core application flows and integration adapters; a real MongoDB instance and provider credentials are required for persistent production use. Map coordinates can be stored on a listing and linked to Google Maps, but geocoding/autocomplete is not included. Payment processing, formal identity verification, and a production legal/privacy policy are intentionally not simulated.
