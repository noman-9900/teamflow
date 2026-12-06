# TeamFlow

**A Collaborative Project and Task Management Platform**

TeamFlow is a full-stack project and task management application designed to help teams organize workspaces, manage projects, assign tasks, and collaborate efficiently.

The platform follows a layered backend architecture with role-based access control, secure authentication, and a responsive React frontend.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [API Overview](#api-overview)
- [Security and Permissions](#security-and-permissions)
- [Development Guidelines](#development-guidelines)

---

## Project Overview

TeamFlow provides a centralized platform where users can create workspaces, organize projects, manage tasks, and collaborate with other team members.

The application is designed around a workspace-based structure. Each workspace can contain multiple projects, and each project can contain multiple tasks.

TeamFlow uses a modular monolithic architecture to keep the application maintainable, scalable, and easy to extend.

## Key Features

### Authentication and Account Management
- User registration and login.
- Secure password hashing.
- Session management.
- Logout and session revocation.
- Password reset through email links.
- Email verification support.
- Protected frontend routes.

### Workspace Management
- Create and manage workspaces.
- View workspace details.
- Manage workspace membership.
- Role-based workspace access.

### Project Management
- Create and manage projects.
- Assign project managers.
- Manage project members and permissions.
- Search, filter, and paginate project records.
- Archive and restore projects.
- Support for active and completed project states.

### Task Management
- Create and manage tasks.
- Assign tasks to team members.
- Set task priorities and statuses.
- Manage task due dates.
- Search and filter tasks.
- Control task operations through backend permissions.

### Collaboration
- Task comments.
- Comment editing and deletion.
- User mentions.
- Task attachments.
- Activity tracking.
- Notifications and notification preferences.

### Dashboard
- Personal and workspace-level dashboard information.
- Workspace and project summaries.
- Task-related statistics.

### Email Integration
- Welcome emails.
- Password reset emails.
- Email verification support.
- Email provider integration through Resend.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| Email | Resend |
| Security | Helmet, CORS |
| Logging | Morgan, Custom Logger |
| Testing | Jest |
| API Testing | Postman |
| Version Control | Git, GitHub |

---

## Architecture

TeamFlow follows a **Layered Architecture with a Modular Monolith approach**.

The backend runs as one application while keeping different responsibilities separated into layers.

### Backend Request Flow

```text
Client Request
      |
      v
    Routes
      |
      v
  Middleware
      |
      v
  Controllers
      |
      v
   Services
      |
      v
    Prisma
      |
      v
  PostgreSQL
```

### Layer Responsibilities

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints |
| Middleware | Authentication, authorization, validation and request processing |
| Controllers | Handle HTTP requests and responses |
| Services | Implement business logic and permission checks |
| Prisma | Database queries and data access |
| PostgreSQL | Persistent application data |

Business logic and permission checks are handled on the backend to prevent unauthorized operations, regardless of frontend restrictions.

---

## Project Structure

The project is organized into separate frontend and backend applications.

```text
TeamFlow/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   │
│   ├── scripts/
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validations/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   ├── .env
│   ├── .env.test
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

*Note: The structure above describes the main application organization. Individual files and folders may evolve as development continues.*

---

## Prerequisites

Make sure the following tools are installed:

- Node.js (LTS recommended)
- npm
- PostgreSQL
- Git
- Visual Studio Code (recommended)
- Postman (for API testing)

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/noman-9900/TeamFlow.git
```

Navigate into the project:

```bash
cd TeamFlow
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory.

Add the required environment variables as described in the Environment Variables section.

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Run Database Migrations

```bash
npx prisma migrate dev
```

This applies the available Prisma migrations to the configured development database.

### 6. Start Backend Server

```bash
npm run dev
```

Backend development server:

```text
http://localhost:5000
```

API base URL:

```text
http://localhost:5000/api/v1
```

Health check:

```text
http://localhost:5000/health
```

### 7. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## Environment Variables

Create the backend `.env` file and configure the following values.

```env
NODE_ENV=development

PORT=5000

DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/teamflow?schema=public"

JWT_SECRET="your_secure_random_secret"

CLIENT_URL="http://localhost:5173"

RESEND_API_KEY="your_resend_api_key"

EMAIL_FROM="TeamFlow <onboarding@resend.dev>"
```

### Environment Variable Description

| Variable | Description |
|---|---|
| NODE_ENV | Application environment |
| PORT | Backend server port |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret used for JWT authentication |
| CLIENT_URL | Frontend application URL |
| RESEND_API_KEY | Resend email service API key |
| EMAIL_FROM | Sender email address |

**Important:**
- Replace placeholder values with your actual configuration.
- Never commit `.env` files or secret keys to GitHub.
- Use a separate test database for automated tests.
- A verified sending domain may be required for production email delivery.

---

## Database Setup

TeamFlow uses PostgreSQL with Prisma ORM.

The Prisma schema defines the application's database models and relationships.

Main application models include:

- User
- UserSession
- Workspace
- WorkspaceMembership
- WorkspaceInvitation
- Project
- ProjectManagerAssignment
- ProjectMemberPermission
- Task
- Comment
- CommentMention
- TaskAttachment
- Activity
- Notification
- NotificationPreference
- EmailActionToken

### Useful Prisma Commands

Generate Prisma Client:

```bash
npx prisma generate
```

Apply development migrations:

```bash
npx prisma migrate dev
```

Check migration status:

```bash
npx prisma migrate status
```

Open Prisma Studio:

```bash
npx prisma studio
```

---

## Running the Application

TeamFlow requires two development servers.

| Application | Command | URL |
|---|---|---|
| Backend | `npm run dev` | `http://localhost:5000` |
| Frontend | `npm run dev` | `http://localhost:5173` |

Start the backend and frontend in separate terminals.

---

## Testing

The backend uses Jest for automated testing.

Navigate to the backend directory:

```bash
cd backend
```

Run the test suite:

```bash
npm test
```

Tests should cover important application functionality, including:

- Authentication.
- API validation.
- Workspace operations.
- Project operations.
- Task operations.
- Authorization and permissions.
- Error handling.

Use a separate test database and configure the test environment before running database-dependent tests.

---

## API Overview

All versioned API endpoints use the following base URL:

```text
/api/v1
```

The application organizes its API around the following resource areas:

| Resource | Purpose |
|---|---|
| Auth | Registration, login, logout and account authentication |
| Workspaces | Workspace management |
| Projects | Project management and assignments |
| Tasks | Task creation and management |
| Comments | Task collaboration |
| Notifications | User notifications and preferences |
| Dashboard | Personal and workspace statistics |

The exact endpoints, request bodies, response formats, and authorization requirements are maintained in the backend route and validation implementations.

---

## Security and Permissions

TeamFlow implements security at multiple levels.

- Passwords are stored using secure hashing.
- Authentication uses JWT-based sessions.
- Protected routes restrict access to authenticated users.
- Backend middleware handles authentication and authorization.
- Zod validates incoming request data.
- Helmet adds HTTP security headers.
- CORS controls cross-origin access.
- Sensitive configuration is stored in environment variables.
- Backend services enforce workspace and project permissions.

### Workspace Roles

| Role | Description |
|---|---|
| OWNER | Manages the workspace and its administration |
| PROJECT MANAGER | Manages assigned project operations |
| MEMBER | Participates in workspace projects and tasks |

Project permissions are enforced by the backend, including task creation and task assignment permissions.

---

## Development Guidelines

The project follows these development principles:

1. Keep routes, controllers, services, and database operations separated.
2. Keep business logic inside service layers.
3. Validate incoming data before processing requests.
4. Enforce permissions on the backend.
5. Use centralized error handling.
6. Write automated tests for important functionality.
7. Keep sensitive credentials out of version control.
8. Use Git to track development changes.
9. Keep the frontend and backend responsibilities clearly separated.

---

## Future Improvements

Potential future improvements include:

- Production deployment and configuration.
- Verified custom email domain.
- Additional automated integration tests.
- Performance optimization.
- Expanded monitoring and logging.
- Further accessibility improvements.

---

## Author

**TeamFlow**

Developed as an industry-style software development project.

**Repository:** https://github.com/noman-9900/TeamFlow

---

## License

This project is currently developed for educational and internship purposes.