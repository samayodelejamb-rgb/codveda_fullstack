# Codveda Full-Stack Development Internship

Completed **all 9 tasks** across **Levels 1–3** of the Codveda Technology Full-Stack Development Internship, progressing from foundational tooling and REST APIs to full-stack deployment, real-time WebSockets, and GraphQL.

## Live Deployment (Level 3 — Task 1)

- **Frontend (Vercel)**: https://cod-full.vercel.app
- **Backend + MySQL (Railway)**: https://codvedafullstack-production.up.railway.app

---

## Project Structure & Tasks

### Level 1 — Basic
| Task | Folder | Highlights |
| :--- | :--- | :--- |
| **Task 1: Setup Development Environment** | [`level-1/task-1`](./level-1/task-1) | Node.js, npm, Git/GitHub setup, and MySQL (`codveda_db`) configuration |
| **Task 2: Simple REST API** | [`level-1/task-2`](./level-1/task-2) | Express 5 CRUD API (`/api/products`), input validation, CORS, and structured error middleware |
| **Task 3: HTML, CSS & JS Frontend** | [`level-1/task-3`](./level-1/task-3) | Semantic HTML, responsive CSS Grid, and vanilla JS `fetch()` client |

### Level 2 — Intermediate
| Task | Folder | Highlights |
| :--- | :--- | :--- |
| **Task 1: React Frontend** | [`level-2/task-1`](./level-2/task-1) | React + Vite SPA with reusable components (`ProductForm`, `ProductCard`, `StatusBanner`), state management, and loading states |
| **Task 2: Authentication & Authorization** | [`level-2/task-2`](./level-2/task-2) | Signup/login with `bcryptjs` password hashing, JWT HTTP-only cookies, and role-based access (`user` vs `admin`) |
| **Task 3: Database Integration** | [`level-2/task-3`](./level-2/task-3) | MySQL + Sequelize ORM (`Category` 1:N `Product`), schema validation, database indexes, pagination, and eager loading |

### Level 3 — Advanced
| Task | Folder | Highlights |
| :--- | :--- | :--- |
| **Task 1: Full-Stack Application** | [`level-3/task-1`](./level-3/task-1) | Integrated Store Manager (React + Express + MySQL + JWT RBAC), `helmet`, `compression`, debounced search, lazy-loaded `AdminPanel`, deployed on Vercel & Railway |
| **Task 2: WebSockets (PulseChat)** | [`level-3/task-2`](./level-3/task-2) | Real-time workspace with Express, `socket.io`, and React (`socket.io-client`): scoped channels, live presence, throttled typing indicators, `@mentions`, and direct user alerts |
| **Task 3: GraphQL API** | [`level-3/task-3`](./level-3/task-3) | Apollo Server 6 + Express 5 + GraphQL + Sequelize with JWT auth, role guards, and `DataLoader` batching to prevent N+1 queries |

---

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), React 19, Vite
- **Backend**: Node.js, Express 5, Socket.io, Apollo Server 6, GraphQL, DataLoader
- **Database & Security**: MySQL, Sequelize ORM, `bcryptjs`, JSON Web Tokens (`jsonwebtoken`), HTTP-only cookies, `helmet`, `compression`, `cors`
- **Deployment**: Vercel (Frontend), Railway (Backend & Managed MySQL)

---

## Running Locally

Each task folder is self-contained. For tasks using MySQL or JWT secrets, copy `.env.example` to `.env` inside that folder and fill in your local values before running:

```bash
npm install
npm run dev
```
