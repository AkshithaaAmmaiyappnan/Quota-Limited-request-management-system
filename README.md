# Quota-Limited Request Management System

A full-stack web application that manages user requests through administrator approval and yearly quota allocation.

## Project Overview

The Quota-Limited Request Management System allows users to register, log in, submit requests, and track their request status. Administrators can manage yearly quotas, review requests, approve or reject submissions, and monitor quota usage.

## Features

- User and Admin authentication using JWT.
- Password hashing using bcrypt.
- Role-based access control.
- Yearly quota allocation and management.
- Request submission and status tracking.
- Admin approval, rejection, and cancellation.
- Automatic quota restoration when requests are rejected or cancelled.
- Prevention of requests when no quota remains.
- Usage reports and request management.

## Technology Stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas
- **ODM:** Mongoose
- **Authentication:** JWT, bcryptjs
- **Frontend:** React
- **API Testing:** Postman
- **Deployment:** Render (Backend), Vercel (Frontend)

## Database Structure

The backend uses three MongoDB collections:

| Collection | Purpose |
|---|---|
| users | Stores USER and ADMIN accounts |
| quotas | Stores yearly quota allocation and usage |
| requests | Stores submitted requests and their status |

Refer to [Collection Diagram Documentation](docs/collection-diagram.md) and [Collection Diagram](docs/collection-diagram.svg) for the database structure.

## Quota Management Workflow

1. Admin assigns a yearly quota to a user.
2. User submits a request.
3. The system checks available quota and reserves one quota unit.
4. Admin reviews the pending request.
5. Approval does not deduct quota again.
6. Rejection restores the reserved quota.
7. Admin cancellation of an approved request restores the deducted quota.

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/AkshithaaAmmaiyappnan/Quota-Limited-request-management-system.git
cd Quota-Limited-request-management-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the required values, including:

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `FRONTEND_URL`

Do not upload your actual `.env` file to GitHub.

### 4. Start the development server

```bash
npm run dev
```

The backend runs on the configured port. By default, the API uses port `5000`.

### 5. Run tests

```bash
npm test
```

## Deployment

- **Backend:** https://quota-request-management-system.onrender.com
- **Frontend:** https://quota-limited-request-management-fr.vercel.app

## API Overview

The backend provides API routes for:

- Authentication: `/api/auth`
- Administration: `/api/admin`
- Request management: `/api/requests`

## Project Documentation

Detailed database documentation and the visual collection diagram are available in the `docs/` directory.

## API Endpoints

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/admin-register |
| POST | /api/auth/login |
| POST | /api/auth/logout |

### Admin

| Method | Endpoint |
|---|---|
| GET | /api/admin/users |
| PUT | /api/admin/assign-quota |
| GET | /api/admin/requests |
| PUT | /api/admin/approve/:requestId |
| PUT | /api/admin/reject/:requestId |
| PUT | /api/admin/cancel/:requestId |
| GET | /api/admin/usage-report |

### User Requests

| Method | Endpoint |
|---|---|
| POST | /api/requests |
| GET | /api/requests/my-requests |
| GET | /api/requests/my-quota |

### General

| Method | Endpoint |
|---|---|
| GET | / |

## Author

Akshithaa Ammaiyappan

B.E. Electronics and Communication Engineering