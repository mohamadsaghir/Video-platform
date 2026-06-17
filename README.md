# Video Platform

A clean, modern video hosting and streaming platform.

## Structure

- **frontend/**: Next.js frontend application.
- **backend/**: Express.js API backend using Prisma.

## Setup

1. Copy `.env.example` to `.env` in both `frontend` and `backend` folders and configure the variables.
2. Install dependencies in both folders: `npm install`
3. Run migrations in the backend: `npx prisma db push`
4. Start the development servers: `npm run dev`
