# BookNook Server

The BookNook Express API provides book management, cover-image upload, borrowing, and return operations. It uses MongoDB and verifies Better Auth JWTs.

## Local development

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set the values locally.
3. Install dependencies and start the API:

   ```sh
   npm install
   npm run dev
   ```

The API listens on port `8800` by default. Check `GET /health` to verify the API and MongoDB connection.

## API routes

- `GET /` and `GET /health` — service and database health.
- `/api/books` — browse, create, update, and delete books.
- `/api/books/my-books` — list books created by the authenticated user.
- `/api/upload/image` — authenticated cover-image upload to ImgBB.
- `/api/borrows` — borrow, list, and return books; borrowing requires a return date within 30 days.
- `/api/borrows/admin` — admin-only borrow management.

Protected routes require a Better Auth JWT in the `Authorization: Bearer <token>` header. Book ownership and admin role checks are enforced by the API.

## Deploy the backend to Vercel

Create a separate Vercel project connected to the backend repository. Use the repository root as the **Root Directory**. Vercel detects the root Express entry point (`index.js`) and runs it as a function; no `vercel.json` rewrite is needed.

Configure these Vercel environment variables for the required deployment environments:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `DB_NAME` | MongoDB database name |
| `CLIENT_URL` | Exact production frontend origin, with no trailing slash |
| `BETTER_AUTH_JWKS_URL` | `<frontend-origin>/api/auth/jwks` |
| `BETTER_AUTH_ISSUER` | The same canonical frontend origin used by Better Auth |
| `BETTER_AUTH_AUDIENCE` | The same canonical frontend origin used by Better Auth |
| `IMGBB_API_KEY` | ImgBB API key for cover uploads |

Set `CLIENT_URL` and the Better Auth issuer/audience/JWKS URL after the frontend has a stable production domain. Add the deployed API origin as the frontend `NEXT_PUBLIC_API_URL`. Configure Google OAuth and SMTP settings in the frontend Vercel project. Keep credentials in Vercel Environment Variables; never commit `.env` files.

Allow the deployed service to connect to MongoDB through the cluster's network-access settings. Verify `GET /health` after deployment; it returns HTTP 503 when MongoDB is unreachable.

Vercel deployment is not yet linked or verified for this repository.

## Separate repositories

- Frontend: [B14-A8-BookNook-Client](https://github.com/ahmedjubayertamim/B14-A8-BookNook-Client)
- Backend: [B14-A8-BookNook-Server](https://github.com/ahmedjubayertamim/B14-A8-BookNook-Server)