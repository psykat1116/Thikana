<div align="center">

<img src="public/OpenGraph.png" alt="Thikana: holiday homes, cabins and unique stays" width="720" />

# Thikana

**Find a place to stay, or host your own.**

A full-stack holiday rental app with search, bookings, payments, refunds and reviews.

[Live demo](https://airbnb-psi-liart.vercel.app) · [Design document](DESIGNDOC.md) · [Database guide](DATABASE.md)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Prisma_6-47a248?logo=mongodb&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.3-fbf0df?logo=bun&logoColor=black)

</div>

> [!NOTE]
> Thikana is Hindi for an address, a place to stay. This is a demo project: payments run in Razorpay's test mode, so no real money moves.

## Features

**For guests**

- Search by country, dates, guests, rooms and bathrooms, and filter by category and price
- Sort by newest, price or rating, or look at all results on a map with price tags
- Photo gallery, amenities, house rules, calendar and map on every listing page
- Clear price breakdown before paying with Razorpay
- A page for every trip with the exact location, check-in times, house rules, a printable receipt and a calendar file
- Full refund when cancelling at least 48 hours before check-in
- Save places, sort them into named wishlists and share a wishlist by link
- Pick up where you left off with recently viewed places
- Review a place after the stay, with ratings for cleanliness, location and value
- Share a place by link, email or social media, or embed it as a card on another website

**For hosts**

- Create a listing step by step, with up to 10 photos
- Mark the exact spot on a map. Visitors only see a rough area until they book
- Choose your own weekend price, cleaning fee, extra fees and discounts for longer stays
- Close days on the calendar when guests can't book
- Edit or delete listings, and see or cancel reservations
- Follow earnings, occupancy, ratings and upcoming guests on a dashboard
- Reply to reviews in public
- Fill in a profile that guests see under "Meet your host", and invite co-hosts

**Accounts**

- Log in with Google, GitHub or email and password
- Connect several login methods to one account

## Tech stack

| Part | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | MongoDB with Prisma 6 |
| Login | NextAuth 4 |
| Payments | Razorpay |
| Photos | Cloudinary |
| Maps | Leaflet with OpenStreetMap |
| Forms and state | React Hook Form, Zustand |
| Hosting | Vercel |

## Getting started

### 1. What you need

- [Bun](https://bun.sh) 1.3 or newer, and [Node.js](https://nodejs.org) 24
- Free accounts for the services in step 3

### 2. Get the code

```bash
git clone https://github.com/psykat1116/Airbnb.git
cd Airbnb
bun install
```

### 3. Set up the services

| Service | What to do |
| --- | --- |
| [MongoDB Atlas](https://www.mongodb.com/atlas) | Create a cluster and copy its connection string, including a database name. If you run MongoDB yourself, it must be a replica set, because bookings use transactions. |
| [Google login](https://console.cloud.google.com/apis/credentials) | Create an OAuth client with the redirect address `http://localhost:3000/api/auth/callback/google`. |
| [GitHub login](https://github.com/settings/developers) | Create an OAuth app with the callback address `http://localhost:3000/api/auth/callback/github`. |
| [Cloudinary](https://cloudinary.com) | Copy your cloud name and create an **unsigned** upload preset. Put the preset's name in `uploadPreset` in [`components/inputs/ImageUpload.tsx`](components/inputs/ImageUpload.tsx). |
| [Razorpay](https://razorpay.com) | Switch to **Test mode** and create an API key and secret. |

For the live site, add the same two callback addresses with your own domain.

### 4. Add your settings

Create a file called `.env.local` in the project folder. Never commit it.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | MongoDB connection string |
| `NEXTAUTH_SECRET` | Any long random text, for example from `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Address of the site. Locally: `http://localhost:3000` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From your Google OAuth client |
| `GITHUB_ID`, `GITHUB_SECRET` | From your GitHub OAuth app |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `RAZORPAY_KEY`, `RAZORPAY_SECRET` | Razorpay test key and secret |
| `RAZORPAY_WEBHOOK_SECRET` | Any long random text. Use the same one in the webhook settings below |

### 5. Prepare the database and start

```bash
bunx prisma generate   # Creates the database client
bunx prisma db push    # Creates the unique indexes in your database
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Commands

| Command | What it does |
| --- | --- |
| `bun dev` | Starts the site for development |
| `bun run build` | Creates the database client and builds the site |
| `bun run start` | Runs the built site |
| `bun run lint` | Checks the code for problems |
| `bun run test` | Runs every test, see [Tests](#tests) |
| `bunx prisma generate` | Run this after every change to `prisma/schema.prisma`, then restart `bun dev` |

## Tests

Download the test browser once:

```bash
bunx playwright install chromium --only-shell
```

Then run everything. The first run also downloads a small MongoDB.

```bash
bun run test
```

| Command | What it checks |
| --- | --- |
| `bun run test:unit` | Prices, dates, rules and input checks, in a few seconds |
| `bun run test:api` | Every API route and page, including two people booking at the same moment |
| `bun run test:e2e` | The site in a real browser, on a computer and on a phone |

Add words to run only the matching tests, and `--no-build` to skip the build when only the tests changed:

```bash
bun run test:api --no-build "same moment"
```

The tests start their own database and a stand-in for Razorpay, and use none of your settings. Your real data is never touched. Pictures of failed browser tests and the server's log are saved in `tests/results`.

## Payments

### Test payments

Use these in the Razorpay window. More are listed in Razorpay's guides for [cards](https://razorpay.com/docs/payments/payments/test-card-details/) and [UPI](https://razorpay.com/docs/payments/payments/test-upi-details/).

| Method | Value |
| --- | --- |
| Card | `5267 3181 8797 5449` with any future expiry date and any CVV |
| UPI | `success@razorpay` |

### Webhook

The webhook confirms a booking even if the guest closes the tab after paying. In the Razorpay Dashboard, open **Account & Settings > Webhooks** and add one:

- **URL:** `https://<your-domain>/api/webhooks/razorpay`
- **Active event:** `order.paid`
- **Secret:** the same value as `RAZORPAY_WEBHOOK_SECRET`
- **OTP in test mode:** `754081`

Razorpay does not accept `localhost` addresses, so the webhook only works on a deployed site that opens without logging in.

## Deployment

1. Import the repository in [Vercel](https://vercel.com).
2. Add every variable from step 4, with `NEXTAUTH_URL` set to your live address.
3. In MongoDB Atlas, allow connections from Vercel.
4. Add the live callback addresses in Google and GitHub, and the webhook in Razorpay.
5. Set your address in [`constant/site.ts`](constant/site.ts). Link previews and the payment window use it.

## Project structure

```text
actions/      Read data for pages (server only)
app/          Pages and API routes
components/   Interface: listings, modals, navbar and form inputs
constant/     Fixed lists: categories, amenities, house rules, site name
hook/         React hooks: search filters, modals, wishlist
libs/         Rules: booking, payments, refunds, reviews, checks on input
pages/api/    NextAuth
prisma/       Database schema
tests/        Unit, API and browser tests
proxy.ts      Keeps private pages behind login
```

## Documentation

- [DESIGNDOC.md](DESIGNDOC.md): how the app is built, how a booking works, and why
- [DATABASE.md](DATABASE.md): every collection, how they connect, and the rules that protect the data
