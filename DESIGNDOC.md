# Design document

This document explains how Thikana works, in plain language. Read it if you want to change the code or understand why something is built the way it is. For setup, see the [README](README.md). For the data, see [DATABASE.md](DATABASE.md).

**Contents**

1. [What the app does](#1-what-the-app-does)
2. [The big picture](#2-the-big-picture)
3. [How the code is organised](#3-how-the-code-is-organised)
4. [How a page is shown](#4-how-a-page-is-shown)
5. [Logging in](#5-logging-in)
6. [Booking a place](#6-booking-a-place)
7. [Cancelling and refunds](#7-cancelling-and-refunds)
8. [Listings and photos](#8-listings-and-photos)
9. [Search, filters and sorting](#9-search-filters-and-sorting)
10. [Reviews](#10-reviews)
11. [Trips, wishlists and the dashboard](#11-trips-wishlists-and-the-dashboard)
12. [Keeping data private and safe](#12-keeping-data-private-and-safe)
13. [API routes](#13-api-routes)
14. [Look and feel](#14-look-and-feel)
15. [Main decisions](#15-main-decisions)
16. [Tests](#16-tests)
17. [Known limits](#17-known-limits)

## 1. What the app does

There are three kinds of people, and one account can be both a guest and a host.

| Person | Can do |
| --- | --- |
| Visitor | Search and look at places |
| Guest | Everything a visitor can, plus book, pay, cancel, save places and write reviews |
| Host | Create, edit and delete places, and see or cancel bookings on them |

## 2. The big picture

The website and its server are one Next.js app on Vercel. It uses a database and a few outside services.

```mermaid
flowchart LR
    B["Browser"]
    subgraph V["Next.js app on Vercel"]
        P["Pages"]
        A["API routes"]
        N["NextAuth"]
        L["Rules in libs/"]
    end
    DB[("MongoDB")]
    RZ["Razorpay"]
    CL["Cloudinary"]
    OA["Google and GitHub"]
    MAP["OpenStreetMap"]

    B -->|"opens a page"| P
    B -->|"saves or changes something"| A
    B -->|"logs in"| N
    B -->|"pays"| RZ
    B -->|"uploads photos"| CL
    B -->|"loads map tiles"| MAP
    P --> DB
    P --> L
    A --> L
    L --> DB
    L -->|"orders and refunds"| RZ
    N --> OA
    N --> DB
    RZ -->|"webhook: order is paid"| A
```

| Service | Used for |
| --- | --- |
| MongoDB | All data: users, places, bookings, reviews |
| Razorpay | Taking payments and sending refunds |
| Cloudinary | Storing photos. The browser uploads straight to it |
| Google and GitHub | Logging in without a password |
| OpenStreetMap | Map pictures |

## 3. How the code is organised

Each folder has one job. The arrows show which part uses which.

```mermaid
flowchart TD
    Pages["app/ pages"] --> Actions["actions/ read data"]
    Pages --> Components["components/ interface"]
    Components --> Hooks["hook/ browser state"]
    Components -->|"HTTP requests"| Api["app/api/ change data"]
    Api --> Libs["libs/ rules"]
    Actions --> Libs
    Libs --> Prisma["Prisma"]
    Prisma --> Mongo[("MongoDB")]
```

- **Reading** happens in `actions/`, which run on the server while a page is being made.
- **Changing** happens in `app/api/`. Every route checks who is asking before it does anything.
- **Rules** live in `libs/`, so the browser and the server can share them. The 48-hour refund rule, for example, is written once in `libs/cancellation.ts`.

## 4. How a page is shown

```mermaid
sequenceDiagram
    participant B as Browser
    participant X as proxy.ts
    participant P as Page on the server
    participant D as MongoDB
    B->>X: Open /trips
    alt Not logged in
        X-->>B: Send to the home page to log in
    else Logged in
        X->>P: Continue
        P->>D: Read this person's trips
        D-->>P: Trips
        P-->>B: Finished page
    end
```

`proxy.ts` guards the private pages: trips, reservations, properties, dashboard, wishlists, profile and account. A shared wishlist is public, but only for people with its link. All other pages are public. Pages are made fresh for each visit, because the top bar depends on who is logged in.

## 5. Logging in

NextAuth handles three ways to log in: Google, GitHub, or email and password. After login, the browser keeps an encrypted cookie. There is no session table in the database.

```mermaid
flowchart TD
    S["Log in with Google or GitHub"] --> K{"Is this login already known?"}
    K -->|Yes| OK["Logged in"]
    K -->|No| C{"Is someone logged in right now?"}
    C -->|Yes| J["Connect it to their account"]
    C -->|No| E{"Does the email already have an account?"}
    E -->|No| NEW["Create an account"] --> OK
    E -->|Yes| M["Ask them to log in the usual way first"]
```

**Why not connect accounts with the same email automatically?** Email addresses are not checked when someone signs up with a password. If accounts joined by themselves, someone could sign up with your email and later get into your account. Connecting is therefore done on purpose, under **Login methods**.

## 6. Booking a place

This is the most important flow. Two rules guide it:

1. **The server decides the price.** The browser only sends the place and the dates. Both use `libs/pricing.ts`, so the price shown is the price charged.
2. **A paid order ends in a booking or a refund.** It is never silently lost.

```mermaid
sequenceDiagram
    actor G as Guest
    participant B as Browser
    participant S as Server
    participant R as Razorpay
    participant D as MongoDB
    G->>B: Choose dates, press Reserve
    B->>S: POST /api/order (place, dates, key)
    S->>D: Check the dates and read the price
    S->>R: Create an order with the price and dates
    S-->>B: Order number
    B->>R: Guest pays in the Razorpay window
    par From the browser
        B->>S: POST /api/reservations (signed payment)
    and From Razorpay
        R->>S: Webhook: order is paid
    end
    S->>S: Check the signature
    S->>R: Read the order
    S->>D: Save booking and payment together
    alt Dates still free
        S-->>B: Booked
    else Someone was faster
        S->>R: Refund the payment
        S-->>B: Dates taken, money on its way back
    end
```

**Why are there two ways to confirm?** A guest may close the tab right after paying. The webhook still arrives, so the booking is made anyway. Both ways run the same code in `libs/confirmBooking.ts`, and running it twice gives the same result as running it once.

**How are double bookings stopped?** Every place has a version number. Every booking first raises it, inside a database transaction. If two people pay at the same moment, both try to change the same number. MongoDB lets one through and makes the other try again. The second one then sees that the dates are taken and is refunded.

**What if the guest presses Reserve twice?** The browser sends an `Idempotency-Key` header: a random code that stays the same while the guest tries to book the same stay. The server remembers which order belongs to the code for a day. Asking again, after a lost connection or after closing the payment window, returns the same order, so there is never a second one to pay by accident. The dates and price are still checked every time. The code is in `libs/orderRequest.ts`.

An order moves through these states:

```mermaid
stateDiagram-v2
    [*] --> Paid: guest pays
    Paid --> booked: dates are free
    Paid --> rejected: dates are taken, payment refunded
    booked --> refunded: cancelled in time, or by the host
    booked --> cancelled: cancelled late, no refund
```

A guest can check in on the same day another guest leaves.

**How is the price worked out?**

```mermaid
flowchart LR
    N["Each night: normal price, or weekend price on Friday and Saturday"] --> D["Long stay: minus the best discount it reaches"]
    D --> C["Plus the cleaning fee and the host's other fees"]
    C --> T["Total"]
```

Only the price per night is required. Hosts can add up to five fees with their own names, charged per stay or per night, and up to five discounts, such as 10% from 7 nights and 25% from 28. Discounts don't add up, and they never lower the fees. The parts of the price are stored with each booking, so receipts stay correct when the host changes them.

**How do hosts close days?** Closed days are saved like a stay without a guest, and they raise the same version number as a booking. If a guest pays for a day while the host closes it, only one of them succeeds. Deleting a place is protected in the same way.

## 7. Cancelling and refunds

```mermaid
flowchart TD
    C["Someone cancels"] --> S{"Has the stay started?"}
    S -->|Yes| N["Not possible"]
    S -->|No| W{"Who cancels?"}
    W -->|Host| F["Full refund"]
    W -->|Guest| H{"48 hours or more before check-in?"}
    H -->|Yes| F
    H -->|No| Z["No refund"]
    F --> R{"Did Razorpay accept the refund?"}
    R -->|No| K["Keep the booking, ask to try again"]
    R -->|Yes| D["Delete the booking"]
    Z --> D
```

The refund goes first and the booking is deleted after it. If the refund fails, nothing is lost and the person can try again. Asking for the same refund twice is safe.

## 8. Listings and photos

- Hosts create a place in eight short steps and can edit everything later on one page.
- Photos go from the browser straight to Cloudinary. The database only stores their addresses. The first photo is the cover.
- `libs/listingInput.ts` checks everything on the server: lengths, whole numbers, known categories and countries, and that photos come from Cloudinary.
- Details such as amenities and house rules are optional. The page leaves out what the host hasn't filled in and never guesses.
- Hosts introduce themselves on the profile page. It appears under "Meet your host" on each of their places. Email addresses are never shown there.
- A host can invite up to five co-hosts. They are shown next to the host only after they accept, and they can't change listings or bookings.
- Hosts with at least 10 reviews and an average of 4.5 stars get a "Top-rated host" badge. The rule is in `libs/reviews.ts`.
- A place with upcoming bookings can't be deleted. The host must cancel them first, so guests get their money back.

## 9. Search, filters and sorting

All filters are kept in the page address, for example `/?locationValue=IN&maxPrice=5000&sort=rating`. That way a search can be shared, bookmarked, and undone with the back button. Prices, counts and sorting that make no sense are ignored.

When dates are chosen, places that are booked or closed on those days are hidden. "Top rated" sorts by average rating, then by the number of reviews.

The map is part of the address too (`view=map`). It only gets the rough area of each place, for everyone, because the page is public.

## 10. Reviews

- Only the guest can review a stay, and only after checkout.
- Each stay has one review. Writing again changes the old one.
- Hosts can't review their own place.
- Guests can also rate cleanliness, location and value. These are optional, so each average counts only the guests who answered.
- The host can publish one reply to each review, and change or remove it.
- Visitors see the reviewer's name and photo, nothing else.

## 11. Trips, wishlists and the dashboard

**Trip page.** Every booking has its own page at `/trips/[reservationId]`, which only its guest can open. It shows the exact location, times, house rules and what was paid. The amounts come from the booking, not from the listing, because the host may have changed the prices since. From there the guest can print a receipt or download a calendar file.

**Wishlists.** The heart saves a place. Saved places can also be sorted into named lists, and a place can be in several. A list is private until its owner shares it. Sharing creates a link with a long random code. When the owner stops sharing, that link stops working for good, and sharing again makes a new one.

**Dashboard.** Hosts see their earnings and occupancy. Everything is worked out from the bookings when the page opens, so nothing can get out of step.

| Number | How it is counted |
| --- | --- |
| Earned | Stays that started in the last 12 months, in the month they started |
| Booked ahead | Stays that haven't started yet |
| Occupancy | Booked nights in the last 90 days, divided by all nights of all places |

Cancelled bookings are not counted, even if the guest got no refund.

**Recently viewed.** The last eight places are remembered in a cookie in that browser and are not saved in the database.

## 12. Keeping data private and safe

| Risk | What protects against it |
| --- | --- |
| Password hashes reaching the browser | The database client leaves them out of every query. Only login asks for them |
| A host's exact address becoming public | The exact pin is left out of every query too. The server sends it only to the host and guests with a booking |
| Someone changing the price | The server works out the price from the database |
| Fake payment messages | Payment results and webhooks must carry a valid signature |
| Editing someone else's place or booking | Every route checks the owner |
| Seeing who booked a place | The public calendar gets dates only |

**How the rough area works.** The map is divided into squares of about 1 km. Every place in a square gets the same centre point, and visitors see a circle of 850 m around it. The place is always inside the circle, but its exact position can't be worked out from it.

```mermaid
flowchart LR
    V["Person opens a listing"] --> Q{"Host, or guest with a booking?"}
    Q -->|Yes| E["Server sends the exact pin"]
    Q -->|No| R["Server sends a rough area"]
```

## 13. API routes

| Route | Method | Who | What it does |
| --- | --- | --- | --- |
| `/api/register` | POST | Anyone | Creates an account with a password |
| `/api/auth/*` | GET, POST | Anyone | Login and logout (NextAuth) |
| `/api/listing` | POST | Logged in | Creates a place |
| `/api/listing/[listingId]` | PATCH, DELETE | Its host | Changes or deletes a place |
| `/api/listing/[listingId]/blocks` | POST | Its host | Closes days |
| `/api/listing/[listingId]/blocks/[blockId]` | DELETE | Its host | Opens them again |
| `/api/profile` | PATCH | Logged in | Changes your own profile |
| `/api/cohosts` | POST | Logged in | Invites a co-host by email |
| `/api/cohosts/[id]` | PATCH, DELETE | PATCH: the invited person. DELETE: either side | Accepts, or ends it |
| `/api/favourites/[listingId]` | POST, DELETE | Logged in | Saves a place or removes it |
| `/api/wishlists` | POST | Logged in | Creates a list |
| `/api/wishlists/[listId]` | PATCH, DELETE | Its owner | Renames, shares, adds or removes a place, or deletes the list |
| `/api/order` | POST | Logged in | Checks the dates and starts a payment. Needs an `Idempotency-Key` header |
| `/api/reservations` | POST | The guest who paid | Confirms a paid booking |
| `/api/reservations/[reservationId]` | DELETE | Its guest or host | Cancels, with a refund if allowed |
| `/api/payment/[reservationId]` | GET | Its guest | Shows payment details |
| `/api/reviews` | POST | Its guest | Writes or changes a review |
| `/api/reviews/[reviewId]/reply` | PUT | The host | Writes, changes or removes the reply |
| `/trips/[reservationId]/calendar` | GET | Its guest | Downloads the calendar file |
| `/api/webhooks/razorpay` | POST | Razorpay | Confirms a paid booking |
| `/embed/[listingId]` | GET | Anyone | Shows a small card of one place, for other websites |

The embed card is the only page meant for display inside other websites. It is plain HTML without scripts, and everything a host wrote is made safe before it is shown.

## 14. Look and feel

- **Simple and modern:** white background, black text, and one strong colour for the main action.
- **Logo:** the word "Thikana", with a map pin as the dot of the "i". It is drawn in `components/Wordmark.tsx`.
- **Colours and shadows** are set once in `app/globals.css`, and the font is Figtree.
- **Phones first:** on a phone there is a bottom menu, photos can be swiped, and the listing page has a booking bar at the bottom.
- **Movement:** pages fade into each other, sections rise as you scroll, pop-ups slide in, and the heart beats when you save a place. The speeds and shapes are set once in `app/globals.css`, and `components/Reveal.tsx` handles scrolling.
- **Charts:** one colour, amounts on hover or keyboard focus, and the same numbers as a table.
- **For everyone:** pop-up windows work with the keyboard, buttons have clear names, and animations stop for people who turned them off.

## 15. Main decisions

| Decision | Why | The downside |
| --- | --- | --- |
| One Next.js app, no separate backend | One project to run and deploy | Website and API can't grow separately |
| Prisma 6, not 7 | Version 7 did not support MongoDB when this was built | Some new features are missing |
| Version number on each place | MongoDB can't forbid overlapping dates by itself | One extra write per booking |
| Booking made in both the browser and the webhook | A closed tab doesn't lose a booking | The code must be safe to run twice |
| Filters in the page address | Searches can be shared | The server must check every value |
| Cookie sessions | No database read just to find the session | A single login can't be ended from the server |

## 16. Tests

`bun run test` runs three groups of tests. [`tests/run.ts`](tests/run.ts) prepares everything they need and cleans up afterwards.

```mermaid
flowchart LR
    Run["tests/run.ts"] --> Unit["Unit tests"]
    Run --> Api["API tests"]
    Run --> E2e["Browser tests"]
    Unit --> Code["Functions in libs/"]
    Api --> Site["A real build of the site"]
    E2e --> Site
    Site --> Mongo[("Temporary MongoDB")]
    Site --> Pay["Stand-in for Razorpay"]
```

- **Unit tests** check functions that need no database: prices, dates, rules and input checks.
- **API tests** send real requests as a host, a guest, a stranger and a visitor. They also send several requests at the same moment, and broken ones.
- **Browser tests** click through the site like a person. Any error in the browser's console fails the test.

Some rules keep the results trustworthy:

- The tests refuse to use a database that isn't on this computer.
- They set every setting themselves, so nothing from `.env.local` is used.
- Every test makes its own people and places, so tests can run at the same time.
- The server runs in UTC and the browser in India's time zone, like the real site. This finds mistakes with dates.
- An unexpected error in the server's log fails the run, even when the page looked fine.

Google and GitHub logins, Cloudinary uploads and Razorpay's own payment window are replaced or left out, because they need the internet and real accounts.

## 17. Known limits

- Payments are in Razorpay's test mode.
- Emails are not verified, and the app sends no emails.
- There is no password reset.
- Guests and hosts can't message each other.
- There is no limit on repeated requests, such as many login attempts.
- The home page loads every matching place at once. With thousands of places it would need pages.
- Dates can be a day off for guests in the few places more than 13 hours ahead of UTC or more than 10 hours behind it, such as Kiribati and American Samoa.
