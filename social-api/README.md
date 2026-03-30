# Social API Lab

Simple Express.js backend demo with JWT auth, CRUD posts, image uploads (multer), Handlebars views, and pagination. Uses in-memory arrays for users/posts (resets on restart).

## Setup
1) Install dependencies:
```sh
npm install
```
2) Run the server:
```sh
npm run start   # or: npm run dev
```
3) Default URL: http://localhost:3000

Environment:
- `PORT` (optional, default 3000)
- `JWT_SECRET` (recommended to override the default)

## API Overview
- POST /api/auth/register — body: `{ "username": "alice", "password": "secret" }`
- POST /api/auth/login — returns `{ token }` (JWT)
- GET /api/posts?page=1&limit=5 — list with pagination
- GET /api/posts/:id — fetch one post
- POST /api/posts — auth required; form-data fields: `title`, `content`, optional `image` file
- PUT /api/posts/:id — auth required; JSON body to update `title`/`content`; supports new `image` file
- DELETE /api/posts/:id — auth required

Auth: Send header `Authorization: Bearer <token>` for protected routes.

Uploads: Served from `/uploads/<filename>`; upload directory is ignored by git.

## Postman
Import the collection at `social-api.postman_collection.json` and set `baseUrl` if not using port 3000. Run Login to populate the `token` variable, then use Create/Update/Delete requests.

## Frontend page
Visit `/` to see posts rendered via Handlebars with basic pagination.

## Notes
- Data is volatile (in-memory). Swap to a real database for persistence.
- For production, hash passwords (e.g., bcrypt) and never commit secrets.
