# KrishiHaat — Farm-to-Home Harvest Pre-Order Platform

A full-stack platform for pre-ordering upcoming harvest batches directly from farmer groups.

## Project structure
- `client/` — Next.js App Router frontend
- `server/` — Express API, feature-based modules and Mongoose models

## Requirements
- Node.js 20+
- MongoDB (local or Atlas)

## Environment setup
The `server/.env` and `client/.env.local` files are included as safe templates. Before running the backend, set your own MongoDB connection string in `server/.env` and replace `JWT_SECRET` with a long random value. Never upload real `.env` credentials to GitHub or share them in public ZIP files.

The default `PAYMENT_MODE=demo` matches the simulated checkout shown in the project demo. It supports bKash, Nagad, Rocket, Visa and Mastercard selections, plus Success, Failure and Cancel test outcomes. Demo payments do not charge real money and do not ask for OTP. A successful demo payment creates a unique transaction record, marks the order paid/confirmed and decrements batch stock once. Failed/cancelled attempts do not mark the order paid or decrement stock.

To use real SSLCommerz sandbox instead, explicitly set `PAYMENT_MODE=sslcommerz`, configure `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`, and set `SERVER_URL` to a publicly reachable HTTPS backend URL so SSLCommerz can call the success/fail/cancel endpoints. A localhost URL cannot receive external gateway callbacks. Do not enable live mode until sandbox callbacks and reconciliation have been tested.

Google sign-in and Gemini assistant require their own credentials; these are optional for the core email/password, batch and demo-payment flow.

## Run locally
### 1. Backend
```bash
cd server
npm install
npm run dev
```
Expected startup messages:
```text
MongoDB connected
KrishiHaat API running on 5000
```
Health check: `http://localhost:5000/api/health`

### 2. Frontend (new terminal)
```bash
cd client
npm install
npm run dev -- -p 3000
```
Open `http://localhost:3000`.

## Demo accounts
If the database has not been seeded yet, run `npm run seed` inside `server/` once. Do not re-seed an existing database unless you intend to reset demo data.

| Role | Email | Password |
|---|---|---|
| Admin | admin@krishihaat.demo | Admin@123 |
| Verified Operator | operator1@krishihaat.demo | Operator@123 |
| Buyer | buyer@krishihaat.demo | Buyer@123 |

## Core flows
- Public harvest listing, search/filter/sort and batch details
- Registration/login with server-issued JWT and role-protected dashboards
- Verified operators create and manage harvest batches
- Buyers create pre-orders and complete the local simulated payment flow
- Unique transaction reference, buyer payment history and admin transaction list
- Conditional stock decrement after successful payment only
- Admin user/operator verification, crop, batch and transaction management
- Optional SSLCommerz sandbox integration when explicitly configured

## Important notes
- The included demo checkout is intentionally simulated. It is for demonstration/testing and does not represent a real payment or bank/mobile-wallet settlement.
- The project uses its existing Express/JWT authentication implementation; it is not BetterAuth.
- External integrations (Google OAuth, Gemini and SSLCommerz) require valid credentials and environment-specific testing.
