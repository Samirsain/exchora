# Exchora — USD to INR Currency Exchange Platform

**Your Dollars. Your Rupees. Simplified.**

Exchora is a modern USD-to-INR currency exchange platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, and **Supabase (PostgreSQL + Storage)**.

## Features

- **Public Website & Live Calculator**: Real-time USD-to-INR conversion backed by database exchange rates, decimal-exact fee breakdowns (`decimal.js`), FAQs, compliance policies, and support ticketing.
- **Customer Dashboard (`/dashboard`)**: Quote-locked exchange request submission, draft/cancel lifecycle across 12 auditable statuses, private payment proof upload, KYC submission, encrypted INR bank beneficiaries, TOTP 2FA, notifications, and printable receipts.
- **Admin Operations Console (`/admin`)**: Real-time DB metrics and Recharts analytics, instant/scheduled exchange rate management with pre-publish simulation, request lifecycle & refund controls, independent payment verification, INR payout settlement & receipts, customer/KYC moderation, brand asset management, and immutable admin activity logs.

## Tech Stack

- **Frontend**: Next.js 16 (App Router + Cache Components), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, Recharts
- **Backend & Validation**: Next.js Route Handlers, `proxy.ts`, Zod v4, React Hook Form, `decimal.js`
- **Database & Storage**: PostgreSQL + Prisma ORM, Supabase Storage (`exchora-documents`, `exchora-brand`)
- **Security**: `bcryptjs`, `jose` HttpOnly JWT + DB-tracked revocable sessions, AES-256-GCM field encryption, RFC 6238 TOTP 2FA, CSRF origin validation, rate limiting

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase PostgreSQL (`DATABASE_URL`, `DIRECT_URL`), Supabase API keys, and `AUTH_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Push the Prisma schema and seed initial data:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Run locally:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests
- `npm run db:push` — Push Prisma schema to PostgreSQL
- `npm run db:seed` — Seed initial Admin account, platform settings, and baseline exchange rate

## Compliance Note

Cross-border currency collection and INR payouts must be executed exclusively through authorized dealer banks or regulated financial partners in compliance with applicable FEMA, RBI, Payment Aggregator, KYC, and AML regulations.
