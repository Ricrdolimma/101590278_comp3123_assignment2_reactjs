# EmployeeDesk — COMP 3123 Assignment 2

Student number **101590278**. EmployeeDesk is a MERN application for registering users and managing each user's employee records, including department/position search and profile pictures. It extends the secured Assignment 1 backend.

The selected deployment is Docker Compose. The frontend, backend, MongoDB and mongo-express run locally as four services.

[Assignment 2 repository](https://github.com/Ricrdolimma/101590278_comp3123_assignment2_reactjs) · [Original Assignment 1 repository](https://github.com/Ricrdolimma/101590278_COMP3123_Assignment1)

## Technologies and architecture

- React, Vite, React Router and Axios, with custom responsive CSS.
- Node.js, Express, Mongoose and MongoDB.
- bcryptjs, JSON Web Tokens, Helmet, express-rate-limit, cors and Multer.
- Docker Compose, a Node backend image and a multi-stage React/Nginx image.
- Postman requests with saved assertions.

```mermaid
flowchart LR
    Browser[Browser]
    Frontend[React / Nginx — localhost port 3000]
    Backend[Express API — localhost port 8081]
    Mongo[MongoDB — internal port 27017]
    Viewer[mongo-express — localhost port 8182]
    Browser -->|Loads React| Frontend
    Browser -->|Axios / Bearer JWT| Backend
    Backend -->|Mongoose / database network| Mongo
    Browser -->|Viewer login| Viewer
    Viewer --> Mongo
```

MongoDB access occurs in the backend and the administrative viewer. React makes HTTP requests to Express. Compose resolves the database hostname `mongo` internally. The browser uses `http://localhost:8081` to reach the API.

MongoDB has an internal Compose network and a named data volume. The frontend joins the application network. The backend and viewer join both networks. Host ports are bound to `127.0.0.1`. The database has no published host port.

```text
101590278_comp3123_assignment2_reactjs/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   ├── server.js
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── uploads/                 generated during local development
│   └── logs/                    generated during local development
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── .dockerignore
│   ├── .env.example
│   └── src/
│       ├── api/
│       ├── auth/
│       ├── components/
│       ├── hooks/
│       └── pages/
└── postman/
    └── COMP3123_Assignment2.postman_collection.json
```

## Run with Docker Compose

Install Docker Desktop with Docker Compose, then start Docker Desktop.

```bash
git clone --branch assignment2 https://github.com/Ricrdolimma/101590278_comp3123_assignment2_reactjs.git
cd 101590278_comp3123_assignment2_reactjs
cp .env.example .env
```

Edit the root `.env` locally. Replace the example JWT, viewer password, cookie secret and session secret with private random values. The JWT secret must contain at least 32 bytes. For each secret, a local terminal can generate a value with `openssl rand -hex 32`. Keep generated values in the ignored `.env` file.

Leave the supplied local URLs and `MONGODB_URI=mongodb://mongo:27017/comp3123_assignment2` in place for this Docker configuration. Stop any host-run backend using port 8081 before starting the containers.

```bash
docker compose up --build
```

Alternatively, run in the background and inspect startup.

```bash
docker compose up --build -d
docker compose ps
```

MongoDB, backend and frontend have health checks. Backend startup waits for MongoDB to become healthy. Frontend startup waits for the backend to become healthy. mongo-express waits for MongoDB.

| Service | Local address |
| --- | --- |
| React application | http://localhost:3000 |
| Backend API | http://localhost:8081 |
| Backend health | http://localhost:8081/health |
| mongo-express | http://localhost:8182 |

Log into mongo-express using the root `.env` values `MONGO_EXPRESS_USERNAME` and `MONGO_EXPRESS_PASSWORD`. Open the database `comp3123_assignment2` to inspect `users` and `employees`.

Nginx falls back to `index.html` for React routes, so directly opening or refreshing a URL such as `/employees/<id>/edit` works.

MongoDB 7.0 is used following a MongoDB 8.0 compatibility failure with the local Docker Linux kernel. Port 8182 was selected for the viewer because ports 8082 and 8083 were already occupied on the development computer.

### Persistence and stopping

| Named volume | Contents |
| --- | --- |
| `mongo7-data` | MongoDB files, including user accounts and employees |
| `employee-uploads` | Uploaded pictures in `/app/uploads` |
| `backend-logs` | Application logs in `/app/logs` |

```bash
docker compose down
```

This stops the stack while preserving the named volumes. `docker compose down -v` removes its named volumes and their data.

For an existing development database whose image paths refer to files in `backend/uploads`, copy those files once after the Docker backend starts.

```bash
docker compose cp backend/uploads/. backend:/app/uploads/
docker compose exec --user root backend chown -R node:node /app/uploads
```

A fresh installation creates pictures through the app's Add/Edit Employee forms.

### Troubleshooting

- If a host port is already allocated, stop the conflicting local service or change that service's host mapping in Compose. Changing the frontend host port also requires a matching `CORS_ORIGIN`.
- If the frontend API URL changes, rebuild the frontend. Vite embeds `VITE_API_BASE_URL` at build time.
- For a stopped container, run `docker compose ps -a` and `docker compose logs --tail=60 <service>`.
- The root `.env` configures Compose. `backend/.env` and `frontend/.env` configure host-run development processes.

## Environment configuration

### Root `.env` for Docker

| Variable | Purpose and example |
| --- | --- |
| `MONGODB_URI` | Internal database URI, `mongodb://mongo:27017/comp3123_assignment2` |
| `JWT_SECRET` | Private token-signing secret containing at least 32 bytes |
| `PORT` | Backend container listening port, `8081` |
| `CORS_ORIGIN` | Allowed frontend origin, `http://localhost:3000` |
| `VITE_API_BASE_URL` | Browser-visible API address, `http://localhost:8081` |
| `MONGO_EXPRESS_USERNAME` | Local database-viewer username |
| `MONGO_EXPRESS_PASSWORD` | Private database-viewer password |
| `MONGO_EXPRESS_COOKIE_SECRET` | Private viewer cookie-signing secret |
| `MONGO_EXPRESS_SESSION_SECRET` | Private viewer session-signing secret |

Only the public API URL is passed to the React build. Backend secrets and MongoDB connection settings are supplied to the backend/viewer services. Frontend variables prefixed with `VITE_` are visible to browser users.

### Host-run development

For a host-run backend, install Node.js 24, copy `backend/.env.example` to `backend/.env`, configure an accessible MongoDB URI and a private JWT secret, then run `npm ci` and `npm start` from `backend/`. Use `CORS_ORIGIN=http://localhost:5173` for the Vite development server. The backend always selects the database `comp3123_assignment2`.

For the frontend, copy `frontend/.env.example` to `frontend/.env`, use `VITE_API_BASE_URL=http://localhost:8081`, then run the following from `frontend/`.

```bash
npm ci
npm run dev
```

Open `http://localhost:5173`. A host-run backend needs an accessible MongoDB instance. The final Docker database configuration keeps its port inside Compose. If using the Docker backend with the Vite development frontend, set the root `CORS_ORIGIN` to `http://localhost:5173` and recreate the backend. Restore `http://localhost:3000` when returning to the Docker frontend.

```bash
npm run lint
npm run build
```

These frontend commands run static checks and create the production bundle.

## API

All employee endpoints require `Authorization: Bearer <jwt>`. Employee ownership is derived from the verified token. Successful responses use the status codes below.

| Method | Endpoint | Status | Behavior |
| --- | --- | --- | --- |
| POST | `/api/v1/user/signup` | 201 | Register username, email and password |
| POST | `/api/v1/user/login` | 200 | Login with username or email, plus password |
| GET | `/api/v1/emp/employees` | 200 | List the authenticated user's employees |
| POST | `/api/v1/emp/employees` | 201 | Create an employee, optionally with a picture |
| GET | `/api/v1/emp/employees/search` | 200 | Search owned employees by department and/or position |
| GET | `/api/v1/emp/employees/:eid` | 200 | Read an owned employee |
| PUT | `/api/v1/emp/employees/:eid` | 200 | Update an owned employee, optionally replacing its picture |
| DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Delete an owned employee and attempt picture cleanup |
| GET | `/health` | 200 | API process health response |

Signup returns a public `user` object without a password. Login returns `token`, `token_type` and `expires_in`. List/search responses use `{ "employees": [...] }`. Single/create/update responses include an `employee` object. Delete returns an empty body.

### Employee fields and validation

Create and update require `first_name`, `last_name`, `email`, `position`, `salary`, `date_of_joining` and `department`. Names, position and department must be trimmed strings of 1–100 characters. Email must be valid and no longer than 254 characters. Salary must be finite and greater than zero. Dates must be real calendar dates formatted `YYYY-MM-DD`.

JSON requests send salary as a number. Multipart requests send it as a text field that the backend converts and validates. Employee IDs must contain 24 hexadecimal characters. Unexpected fields are rejected. A client-supplied `user` field returns 403.

Usernames use 3–30 letters, numbers or underscores and are normalized to lowercase. Signup passwords require at least 8 characters, a letter and a number, with a maximum of 72 UTF-8 bytes.

### Search

```text
GET /api/v1/emp/employees/search?department=engineering&position=developer
```

Search accepts either field or both. Matching is case-insensitive and supports partial text. Both supplied conditions must match. Regex characters are escaped before querying MongoDB. Empty, oversized, repeated/non-string and unknown parameters are rejected. Missing search terms return 400. A valid search with no matches returns 200 and `{ "employees": [] }`.

The search route is declared before the employee-ID route. Every search includes the authenticated user's owner ID. React submits filters to this backend endpoint and provides a Clear button to return to the full owned list.

### Picture upload

POST and PUT accept `multipart/form-data`. Add the seven employee fields as text entries and the optional image as the file field `profile_picture`. Let Axios or Postman set the multipart boundary automatically.

JPEG, PNG and WebP files up to 2 MB are accepted. Multer checks the reported MIME type and size. The storage helper also checks the file signature against the declared type. Files receive generated UUID names and are saved under `uploads/`. MongoDB stores the `/uploads/<filename>` path in `profile_picture`.

List, single and search responses return that field. Uploaded pictures are available through the API's `/uploads/` static route with cross-origin image display enabled and MIME sniffing disabled. React previews the selected file before submitting and uses initials when an employee has no picture.

An update without a new file preserves the previous picture. Picture replacement removes the previous file after the database update. Deletion attempts to remove the associated file. Storage cleanup accepts only the generated UUID path format. The backend checks ownership before saving a replacement picture. A failed database operation attempts cleanup of its new file.

Disallowed types and mismatched signatures return 400. Oversized files return 413.

## Authentication, authorization and frontend

Passwords are hashed using bcryptjs with cost 12. Login issues a one-hour HS256 JWT containing the user ID as its subject. Authentication verifies the signature, algorithm, issuer, audience, subject and user existence.

React's AuthProvider manages login state. The JWT is stored in `localStorage` so a page refresh preserves the session. The shared Axios instance reads its base URL from `VITE_API_BASE_URL` and attaches the token to requests. A protected-request 401 clears the matching stored token and emits a session-expired event. The provider clears its state, and protected routes redirect to `/login` with a session message. A late response for an older token cannot clear a newer token.

Logout clears the token and redirects to login. Storage events synchronize account changes and logout across tabs. Route content remounts when the token changes so employee data from the previous user is cleared.

`localStorage` is accessible to JavaScript running on the page and therefore carries an XSS token-theft risk. The implemented session flow uses Bearer tokens. HTTP-only cookie authentication is a possible future improvement and would require coordinated backend/frontend changes and CSRF protection.

All employee queries enforce ownership on the server using the authenticated ID. The client cannot choose an owner. Missing employees and employees owned by another user both return 404, and their details/edit screens expose no modification controls.

| Frontend route | Access and screen |
| --- | --- |
| `/login` | Public login with username or email |
| `/signup` | Public registration |
| `/employees` | Protected list, backend search and delete confirmation |
| `/employees/add` | Protected employee form with picture preview |
| `/employees/:id` | Protected details and delete confirmation |
| `/employees/:id/edit` | Protected prefilled form and picture replacement |
| Other URLs | Page not found |

Authenticated users visiting login/signup return to the employee list. Forms use controlled inputs, labels and field errors. Pending submissions are disabled. The employee form is shared by add/edit. The list has loading, empty, search-empty, error and retry states. Salaries display as CAD. Joining dates use UTC calendar formatting.

Errors shown in the UI cover invalid credentials, duplicate accounts, validation, missing/unowned records, invalid sessions, 429 responses, network failures, server errors and upload restrictions. Error displays use readable messages. Delete uses a modal confirmation with Cancel focused initially and duplicate submission protection.

## Security, logging and health

Helmet applies security headers to API responses. CORS allows the configured frontend origin, required methods and the Authorization header. Signup and login share a limit of 10 requests per IP address per minute, with a readable 429 response. The UI advises waiting one minute.

The backend validates user-controlled employee/authentication fields, search parameters, IDs and uploaded files. Central error handling returns JSON for parse/upload/unhandled errors. The API uses 400, 401, 403, 404, 409, 413, 429 and 500 for relevant failures. Private environment files, dependencies, generated logs and uploaded files are ignored by Git and excluded from Docker build contexts as appropriate.

The backend writes `logs/app.log` locally, or `/app/logs/app.log` in Docker. Entries include UTC timestamps, methods, route templates, statuses, startup/database events and request categories such as authentication attempts, validation failures, ownership failures and rate limits. Request bodies, passwords, full tokens, JWT secrets and database credentials are excluded.

```bash
docker compose exec backend tail -n 25 /app/logs/app.log
docker compose logs --tail=60 backend
```

Open `http://localhost:8081/health` to see the following response.

```json
{
  "status": "ok",
  "message": "API is running"
}
```

The server initially connects to MongoDB before listening. The Docker backend health check calls this endpoint.

## API and UI testing

Import `postman/COMP3123_Assignment2.postman_collection.json` into Postman. This is the current collection with 85 requests across seven folders. Older Assignment 1 exports remain as historical files.

Create a local Postman environment and set `baseUrl=http://localhost:8081`. Configure `userAEmail`, `userAPassword`, `userAUsername`, `userBEmail`, `userBPassword`, `signupPassword`, `wrongPassword=WrongPassword2026!` and `invalidToken=invalid-test-token` as needed for each scenario. The unique-signup script generates `signupUsername` and `signupEmail`. Login scripts store `tokenA`/`tokenB`, and employee-creation scripts store `employeeId`/`employeeBId`.

Run relevant requests manually in their scenario order and inspect their saved tests. Use fresh tokens before protected tests. Ownership tests need a record for each user. Delete scenarios remove their test records. Wait for the one-minute authentication window to reset between authentication-heavy test groups. Running the whole collection in one burst can trigger rate limits during requests intended to test another behavior.

The Profile Picture Uploads folder has 17 numbered requests. Start at 01, select the required local file under Body/form-data, and proceed in order. Use two valid PNGs, a text file, a valid image larger than 2 MB and a text file named with a `.png` extension for its failure scenarios. Request 01 stores `uploadEmployeeId`, `uploadTestEmail`, `initialPicturePath` and `currentPicturePath` in the environment. These values support replacement, ownership and cleanup checks. Request 15 deletes that folder's test employee.

Verified backend scenarios include auth, employee CRUD, search combinations/validation, case-insensitive matching, literal regex characters, empty results, two-user restrictions, malformed/missing authentication, duplicate signup, rate limiting, picture creation/replacement, invalid types, large files, misleading extensions and cleanup.

Verified UI scenarios include registration/validation, login, session refresh, logout/back-button protection, employee creation/details/editing, picture preview/replacement/rejection, delete confirmation/cancellation/success, search and clear controls, two-user list/search isolation, blocked cross-user detail/edit routes, invalid-session redirect, duplicate signup, incorrect credentials, 429 feedback and cross-tab session changes. Network and HTTP 500 UI errors were checked using controlled Axios failure simulations. The temporary simulation page was removed afterward.

Screenshots provide the corresponding successful/failure evidence, MongoDB documents and ownership relationships, hashed passwords, stored picture paths, local logging, health and the running Docker services.

### Non-sensitive demo accounts

These synthetic accounts were used in the development database. A fresh clone creates an empty database. Register them through `/signup` when reproducing the marking scenarios on a fresh installation.

| User | Username | Email | Demo password |
| --- | --- | --- | --- |
| A | `ui_demo_a` | `ui_demo_a@example.com` | `StudyDemoA2026!` |
| B | `ui_demo_b` | `ui_demo_b@example.com` | `StudyDemoB2026!` |

Create Casey Parker under User A and Jordan Taylor under User B, both in Engineering with developer positions. Confirm each user's list and search show only their own record. Copy each record's details URL, switch accounts and try both its details and `/edit` URL. Expect an employee-not-found message. The backend Postman scenarios also verify cross-user update/delete rejection.

## Known limitations

- This is a local HTTP Docker deployment. Public deployment would require HTTPS, production secret management and operational controls.
- JWTs use localStorage and expire after one hour. Logout clears the client session. Token revocation and refresh-token flows are future improvements.
- Upload validation checks MIME type and signatures. It does not fully decode, re-encode or malware-scan images. Picture URLs can be read by anyone who knows the URL, while employee-record APIs require authentication and ownership.
- The health endpoint reports the API process status after initial database connection. It does not continuously probe database readiness.
- A filesystem failure can leave an orphaned picture after a database operation. Cleanup failures are logged, and there is no background reconciliation job.
- Demo accounts and database records live in Docker volumes. They must be created on a fresh installation.
- Fonts use Google Fonts with a local sans-serif fallback when unavailable.

## AI assistance and references

OpenAI ChatGPT/Codex assisted with implementation, explanations, testing guidance, Docker configuration and documentation. Generated work was reviewed through syntax/build checks, Postman requests and React UI tests. The course's AI Usage Declaration must be completed separately using the official D2L form.

- [React documentation](https://react.dev/)
- [React Router documentation](https://reactrouter.com/)
- [Axios documentation](https://axios-http.com/docs/intro)
- [Express documentation](https://expressjs.com/)
- [Mongoose documentation](https://mongoosejs.com/docs/)
- [Vite environment-variable documentation](https://vite.dev/guide/env-and-mode)
- [Docker Compose startup and health checks](https://docs.docker.com/compose/how-tos/startup-order/)
- [mongo-express Docker configuration](https://github.com/mongo-express/mongo-express-docker)
- [ChatGPT](https://chatgpt.com/)
