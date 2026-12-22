# 🌾 KrishiHaat — Server

### Backend API for Smart Agricultural Marketplace

**KrishiHaat Server** is the backend application powering the KrishiHaat agricultural marketplace. It provides API services for authentication, crop management, batch management, orders, payments, analytics, and AI-powered functionality.

Built with Node.js, Express.js, and MongoDB, the server provides the core business logic and data management for the KrishiHaat platform.

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/)

---

## ✨ Key Features

- **Authentication & Authorization:** User registration, login, and role-based access.
- **Role Management:** Admin, Operator, and User roles.
- **Crop Management:** API endpoints for agricultural crop information.
- **Batch Management:** Manage and retrieve crop batches.
- **Order Management:** Handle customer orders and order information.
- **Payment Processing:** Payment-related API functionality.
- **AI Services:** AI-powered agricultural assistance.
- **Operator Analytics:** Operator-specific analytics and management.
- **Admin Analytics:** Administrative monitoring and management.
- **Database Integration:** MongoDB Atlas connectivity.
- **CORS Configuration:** Controlled communication with the frontend.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB Atlas | Cloud database |
| Mongoose | Database modeling |
| JWT | Authentication |
| Google Auth Library | Google authentication |
| Google Generative AI | AI integration |
| Axios | HTTP requests |
| CORS | Cross-origin resource sharing |
| Morgan | HTTP request logging |
| Vercel | Deployment |

## 📁 Project Structure

```text
server/
├── api/
│   └── index.js
├── src/
│   ├── modules/
│   │   ├── user/
│   │   ├── crop/
│   │   ├── batch/
│   │   ├── order/
│   │   ├── payment/
│   │   └── analytics/
│   ├── app.js
│   ├── server.js
│   └── seed.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── vercel.json
```

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/nawrin30/KrishiHaat-server.git
```

### 2. Navigate to the project

```bash
cd KrishiHaat-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the server root directory.

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

CLIENT_URL=http://localhost:3000

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

GEMINI_API_KEY=your_gemini_api_key

PAYMENT_MODE=demo
```

Replace the example values with your actual credentials.

### 5. Start the development server

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

### 6. Seed the database (optional)

To populate the database with demo data:

```bash
npm run seed
```

## 🔌 API Endpoints

The API is organized into the following modules:

| Module | Base Endpoint | Description |
|---|---|---|
| Health | `/api/health` | Server health check |
| Authentication | `/api/auth` | User authentication |
| Crops | `/api/crops` | Crop-related operations |
| Batches | `/api/batches` | Batch management |
| Orders | `/api/orders` | Order management |
| Payments | `/api/payments` | Payment operations |
| AI | `/api/ai` | AI-powered services |
| Operator | `/api/operator` | Operator analytics |
| Admin | `/api/admin` | Admin analytics |

### Health Check

```http
GET /api/health
```

Example response:

```json
{
  "ok": true,
  "name": "KrishiHaat API"
}
```

## 🌐 Live Deployment

**Backend API:**  
https://krishihat-three.vercel.app

**Health Check:**  
https://krishihat-three.vercel.app/api/health

The backend is deployed on Vercel using a serverless API entry point.

## 🔗 Frontend Repository

**GitHub:**  
https://github.com/nawrin30/KrishiHaat-client

**Live Website:**  
https://krishihaat-nine.vercel.app

## 🔐 Security

- Keep database credentials private.
- Never expose JWT secrets or Google Client Secrets.
- Configure allowed frontend origins through `CLIENT_URL`.
- Use environment variables for sensitive configuration.
- Do not commit `.env` files to GitHub.

## 👩‍💻 Developer

**Nawrin Tarannum**

- GitHub: [@nawrin30](https://github.com/nawrin30)

---

<p align="center">
  Built with ❤️ to empower the agricultural community.
</p>