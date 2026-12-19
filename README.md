# LostLink — Smart Lost & Found Platform

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application that helps students, employees, and visitors report lost or found belongings, discover **Smart Match Suggestions** automatically, submit ownership claims, and complete verified handovers through an admin approval workflow.

---

## Problem Statement

People frequently lose wallets, ID cards, earbuds, keys, bottles, and calculators across colleges, offices, and public campuses. Traditional notice boards and fragmented chat groups make it slow and unreliable to connect finders with rightful owners.

**LostLink** solves this by centralizing reports with structured metadata and photographs, running an automatic weighted matching engine whenever a report is submitted or updated, notifying both reporters immediately, and ensuring safe returns through administrator claim verification.

---

## Key Features

- **Report Lost Items & Found Items**: Guided forms with category, location, specific area, date, color, brand, description, and contact privacy preferences.
- **Photo Uploads**: Drag-and-drop or click-to-upload item images with server-side validation (MIME type + file extension + 5 MB size cap via Multer).
- **Search & Multi-Filter Browsing**: Live search across titles, descriptions, brands, colors, and locations; filter by report type (`Lost` / `Found`), category, and status (`Open` / `Resolved`); sort and paginate results.
- **Smart Match Suggestions *(Unique Feature)***: Automatically compares every open lost/found pair using a weighted **0–100 scoring algorithm**:
  - **Category** (30 pts — exact or related category pairs)
  - **Location similarity** (25 pts — exact, overlapping substring, or shared location tokens)
  - **Title & Description keywords** (30 pts — normalized, stopword-filtered Jaccard + overlap blend)
  - **Color & Brand attributes** (10 pts — checks structured fields and cross-mentions in text)
  - **Date proximity** (5 pts)
  - Displays a transparent score breakdown bar and human-readable reasons for every suggestion.
- **Real-Time In-App Notifications**: Alerts **both** the lost item reporter and the found item reporter when a potential match (score ≥ 45) is detected, and notifies users on claim submissions, approvals, and rejections.
- **Ownership Claims & Admin Approval System**:
  - Users submit distinguishing ownership proof (blocks self-claims and duplicate pending claims).
  - Admins review claims in the **Admin Approval Panel** with optional verification/pickup notes.
  - Approving a claim automatically resolves the item (and linked matched report), marks the match as **confirmed**, auto-rejects competing pending claims, and notifies every affected user.
- **Authentication & Role-Based Access**: JWT authentication with `bcryptjs` password hashing, protected routes, ownership checks, and strict server-side input validation.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, React Router DOM v6, Axios, Lucide React, modern custom CSS |
| **Backend** | Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer, `express-validator`, Helmet, CORS, Morgan |
| **Database** | MongoDB (supports local `mongod`, MongoDB Atlas, or zero-setup `mongodb-memory-server` fallback for local demos/tests) |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert`), Supertest |

---

## Application Architecture

```text
lostlink/
├── package.json              # Root scripts (dev, build, start, seed, test)
├── server/
│   ├── server.js             # Entry point (DB connection + graceful shutdown)
│   ├── .env.example          # Environment variable template
│   ├── uploads/              # Uploaded item photographs
│   ├── src/
│   │   ├── app.js            # Express middleware, CORS, Helmet, routes, error handlers
│   │   ├── config/           # env.js, db.js (Atlas/local URI + optional memory server)
│   │   ├── models/           # User, Item, Match, Claim, Notification schemas
│   │   ├── middleware/       # auth.js, upload.js, validate.js, errorHandler.js
│   │   ├── services/         # matchService.js (Smart Match engine), notificationService.js
│   │   ├── controllers/      # auth, item, match, claim, notification, admin
│   │   ├── routes/           # REST API route definitions + express-validator rules
│   │   ├── utils/            # ApiError, asyncHandler, shared constants
│   │   └── seed.js           # Realistic sample campus data & auto-generated matches
│   └── tests/
│       ├── matchService.test.js      # Unit tests for scoring & tokenization
│       └── api.integration.test.js   # End-to-end API & DB workflow tests
└── client/
    ├── vite.config.js        # Dev server proxy (/api & /uploads -> localhost:5000)
    └── src/
        ├── api/client.js     # Axios instance with JWT interceptor & error normalization
        ├── context/          # AuthContext (session + notification polling)
        ├── components/       # Navbar, ItemCard, MatchCard, NotificationBell, Toasts, etc.
        ├── pages/            # Home, Browse, Report, ItemDetail, Matches, Dashboard, Admin, Login, Register
        └── utils/            # Constants, date helpers, score labels, image URL resolver
```

### Key REST API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Auth | Get current signed-in user |
| `GET` | `/api/items` | Public | Search, filter, sort, and paginate reports |
| `GET` | `/api/items/stats` | Public | Aggregate live counts for homepage |
| `GET` | `/api/items/:id` | Public | Report detail + Smart Match suggestions |
| `POST` | `/api/items` | Auth | Create report (with optional `image` multipart upload) & run Smart Match |
| `PUT` | `/api/items/:id` | Owner / Admin | Update report & recompute matches |
| `DELETE` | `/api/items/:id` | Owner / Admin | Delete report + related matches, claims, notifications |
| `GET` | `/api/matches` | Public / Auth | List Smart Match suggestions (`status`, `scope`, `minScore`) |
| `POST` | `/api/matches/recompute/:itemId` | Owner / Admin | Re-run Smart Match scan for an item |
| `PATCH` | `/api/matches/:id/status` | Involved / Admin | Dismiss (or Admin confirm) a match |
| `POST` | `/api/claims` | Auth | Submit ownership verification claim |
| `GET` | `/api/claims/mine` | Auth | List current user's claims |
| `DELETE` | `/api/claims/:id` | Owner / Admin | Withdraw a pending claim |
| `GET` | `/api/notifications` | Auth | List notifications & unread count |
| `PATCH` | `/api/notifications/:id/read` | Auth | Mark one notification read |
| `PATCH` | `/api/notifications/read-all` | Auth | Mark all notifications read |
| `GET` | `/api/admin/overview` | Admin | Dashboard stats |
| `GET` | `/api/admin/claims` | Admin | List all claims (filterable by status) |
| `PATCH` | `/api/admin/claims/:id/review` | Admin | Approve or reject a claim with note |
| `PATCH` | `/api/admin/items/:id/status` | Admin | Update item lifecycle status |

---

## Setup & Installation

### Prerequisites

- **Node.js** v18+ (tested on v24.15.0)
- **npm** v9+
- **MongoDB** (local `mongod` or a free MongoDB Atlas cluster) — *optional if you enable `USE_IN_MEMORY_DB=true` for zero-setup demos.*

### 1. Install dependencies

```bash
git clone https://github.com/SKP36/lostlink.git
cd lostlink
npm run install:all
```

### 2. Configure environment variables

Copy the example file:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

- **With MongoDB Atlas / Local MongoDB**:
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/lostlink
  USE_IN_MEMORY_DB=false
  JWT_SECRET=your-strong-random-secret
  ```
- **Zero-setup Demo Mode (no local MongoDB required)**:
  ```env
  USE_IN_MEMORY_DB=true
  ```
  When `USE_IN_MEMORY_DB=true`, LostLink automatically boots an in-memory MongoDB server and seeds demo data on startup (data resets on restart).

### 3. Seed sample data *(for persistent MongoDB only)*

```bash
npm run seed
```

### 4. Run the application

Start both the Express API (`http://localhost:5000`) and React Vite dev server (`http://localhost:5173`):

```bash
npm run dev
```

Or run them separately:

```bash
# Terminal 1 - Backend
npm run dev --prefix server

# Terminal 2 - Frontend
npm run dev --prefix client
```

### Demo Accounts (Seeded)

| Role | Email | Password |
| --- | --- | --- |
| **User** | `aarav@lostlink.edu` | `Password123!` |
| **User** | `maya@lostlink.edu` | `Password123!` |
| **User** | `rohan@lostlink.edu` | `Password123!` |
| **Admin** | `admin@lostlink.edu` | `Password123!` |

*(Convenient quick-fill buttons are also available on the Login page.)*

---

## Testing & Verification

Run the automated unit and API integration tests (uses an isolated in-memory MongoDB instance automatically):

```bash
npm test
```

### Test Coverage

- **Unit Tests** (`server/tests/matchService.test.js`): verifies high-confidence matching (black wallet near Central Library), low scores for unrelated items, partial location overlap & attribute cross-matching, and stopword/plural tokenization.
- **API Integration Tests** (`server/tests/api.integration.test.js`): exercises health check, user registration & duplicate email rejection, validation errors, auth protection, creating matching lost/found reports, Smart Match persistence + dual notifications, search/filter queries, self-claim & duplicate-claim blocking, admin authorization, claim approval resolving both items & confirming the match, and invalid ObjectId / 404 error handling.

---

## Known Limitations

1. **Image Storage**: Uploaded photos are stored locally on disk under `server/uploads/`. For multi-instance cloud deployment, replace Multer disk storage with S3 or Cloudinary.
2. **Matching Algorithm**: Uses deterministic weighted token similarity rather than semantic embeddings/vector search, so synonyms (e.g., *"cellphone"* vs *"smartphone"*) may score lower unless they share category, location, color, or brand.
3. **Notification Delivery**: Notifications are currently in-app with periodic polling (20s). WebSockets (Socket.io) and email alerts (Nodemailer) can be added for real-time push delivery.
4. **In-Memory Mode**: When `USE_IN_MEMORY_DB=true`, data is ephemeral and resets when the server restarts. Always use a persistent MongoDB URI for production.

---

## AI Development Experience (Code0 VS Code Extension)

> **Note:** Update this section after completing your hands-on tasks with the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) so it accurately reflects your own verified workflow before submitting.

The initial MERN architecture and full-stack implementation of LostLink were scaffolded with AI assistance, and the following checklist outlines 3–5 specific activities to run and document using **Code0 (`frigga.code0`)** inside VS Code:

1. **Codebase Understanding & Architecture Review**
   - *Task:* Ask Code0 to explain the data flow from `POST /api/items` through `matchService.js` to `Notification`.
   - *How it helped:* *(fill in after running Code0)*
   - *Independent verification:* *(e.g., traced controller + model calls and checked MongoDB documents)*
   - *Outcome:* *(fill in)*

2. **Smart Match Algorithm Enhancement**
   - *Task:* Use Code0 to add a synonym dictionary (e.g., `phone` ↔ `mobile`, `earbuds` ↔ `airpods`, `bag` ↔ `backpack`) to `server/src/services/matchService.js`.
   - *How it helped:* *(fill in)*
   - *Independent verification:* *(ran `npm test` and added a test case in `matchService.test.js`)*
   - *Outcome:* *(fill in)*

3. **Frontend Feature Enhancement (Item Edit Form)**
   - *Task:* Use Code0 to add an "Edit Report" button/page wired to the existing `PUT /api/items/:id` endpoint.
   - *How it helped:* *(fill in)*
   - *Independent verification:* *(tested editing a report in the browser and confirmed Smart Matches updated)*
   - *Outcome:* *(fill in)*

4. **Debugging & Security / Validation Audit**
   - *Task:* Ask Code0 to review `claimController.js`, `adminController.js`, and `upload.js` for edge cases.
   - *How it helped:* *(fill in)*
   - *Independent verification:* *(verified duplicate claims, unauthorized access, and invalid file uploads return proper 4xx responses)*
   - *Outcome:* *(fill in)*

5. **Additional Automated Tests**
   - *Task:* Use Code0 to add tests for image upload validation, claim withdrawal, and admin rejection notifications.
   - *How it helped:* *(fill in)*
   - *Independent verification:* *(executed `npm test` and verified all assertions pass)*
   - *Outcome:* *(fill in)*

---

## Screenshots & Demo

*(Add screenshots of the Home Page, Browse/Search, Report Form with Photo Upload, Smart Match Suggestions breakdown, Notification Bell, and Admin Approval Panel after running locally.)*
