# InsuredMine

Node.js API for policy and user management with MongoDB. Implements file upload (XLSX/CSV) via worker threads, policy search, aggregated policies by user, CPU-based auto-restart, and scheduled message insertion.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment**
   - Copy `.env.example` to `.env` and set:
     - `PORT` (default: 3000)
     - `MONGODB_URI` (default: `mongodb://localhost:27017/insuredmine`)

3. **Run MongoDB** locally or set `MONGODB_URI` to your Atlas/local instance.

## Running the server

- **Normal (no auto-restart):**
  ```bash
  npm start
  ```

- **With CPU-based auto-restart (restarts when CPU ≥ 70%):**
  ```bash
  npm run start:with-restart
  ```

## API Reference

### Task 1 – Data & policies

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload XLSX/CSV; body: `file` (multipart). Parsing runs in a **worker thread**; data is written to MongoDB (Agent, User, UserAccount, LOB, Carrier, Policy). |
| GET | `/api/policies/search?username=<first name>` | Search policy info by user's first name (username). |
| GET | `/api/policies/aggregated-by-user` | Aggregated policies grouped by each user. |

**Expected file columns (case-insensitive):**  
Agent Name, First Name, DOB, Address, Phone Number, State, Zip Code, Email, Gender, User Type, Account Name, Category Name (LOB), Company Name (Carrier), Policy Number, Policy Start Date, Policy End Date.

### Task 2 – CPU & scheduled messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scheduled-messages` | Schedule a message. Body: `{ "message": "...", "day": "2025-02-25", "time": "14:30" }`. The message is **inserted into the messages collection** at that day and time (scheduler runs every 60s). |
| GET | `/api/scheduled-messages` | List pending scheduled messages. |
| GET | `/api/scheduled-messages/inserted` | List messages that were inserted at their scheduled day/time. |

**CPU monitor:**  
Real-time CPU utilization is checked every 2 seconds. When usage reaches **70%**, the server exits so it can be restarted (use `npm run start:with-restart` or a process manager like PM2).

## MongoDB collections

- **agents** – Agent Name  
- **users** – First name, DOB, address, phone, state, zip, email, gender, userType  
- **useraccounts** – Account Name, userId  
- **lobs** – Policy category (category_name)  
- **carriers** – Company name (company_name)  
- **policies** – Policy number, start/end date, category ref, carrier ref, userId  
- **scheduledmessages** – Scheduled message, day, time, inserted flag  
- **messages** – Messages inserted at scheduled day/time  

## Health

- `GET /health` – Returns `{ "ok": true, "timestamp": "..." }`.
