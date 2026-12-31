# Database guide

Thikana stores its data in **MongoDB** and talks to it through **Prisma**. The full definition is in [`prisma/schema.prisma`](prisma/schema.prisma). This guide explains it in plain language. To see how the app uses the data, read [DESIGNDOC.md](DESIGNDOC.md).

> [!TIP]
> New to MongoDB? A **collection** is like a table, and a **document** is like a row. Each document has a unique `_id`, which Prisma calls `id`.

## The collections

| Collection | One document is | Made when |
| --- | --- | --- |
| `User` | A person | They sign up |
| `Account` | A Google or GitHub login of a person | They first use or connect that login |
| `CoHost` | A person who helps a host | The host invites them |
| `Listing` | A place to stay | A host creates it |
| `Reservation` | A booked stay | A payment is confirmed |
| `Payment` | The payment for a stay | Together with the reservation |
| `Review` | A guest's rating of a stay | After checkout |
| `BlockedDate` | Days the host has closed | The host closes them |
| `Wishlist` | A named list of saved places | A guest creates it |
| `OrderRequest` | A request to start a payment | A guest presses Reserve |
| `BookingOrder` | A Razorpay order the app has dealt with | A payment is confirmed or rejected |

## How they connect

```mermaid
erDiagram
    User ||--o{ Account : "logs in with"
    User ||--o{ Listing : "hosts"
    User ||--o{ Reservation : "books"
    User ||--o{ Payment : "pays"
    User ||--o{ Review : "writes"
    User ||--o{ CoHost : "invites or helps"
    User ||--o{ Wishlist : "sorts places into"
    Listing ||--o{ BlockedDate : "is closed on"
    Listing ||--o{ Reservation : "is booked by"
    Listing ||--o{ Review : "receives"
    Reservation ||--o| Payment : "is paid with"
    Reservation ||--o| Review : "is rated in"

    User {
        ObjectId id PK
        string name
        string email UK
        string image
        string hashedPassword "never loaded by default"
        ObjectId[] favouriteIds "saved places"
        string about "public profile"
        string[] languages
        datetime createdAt
    }
    Account {
        ObjectId id PK
        ObjectId userId FK
        string provider "google or github"
        string providerAccountId
    }
    Listing {
        ObjectId id PK
        ObjectId userId FK "the host"
        string title
        string category
        string locationValue "country code"
        int price "rupees per night"
        string[] images
        float[] pin "never loaded by default"
        datetime createdAt
    }
    Reservation {
        ObjectId id PK
        ObjectId userId FK "the guest"
        ObjectId listingId FK
        datetime startDate
        datetime endDate
        int totalPrice "rupees"
    }
    Payment {
        ObjectId id PK
        ObjectId userId FK
        ObjectId reservationId FK, UK
        string paymentId "from Razorpay"
        string orderId "from Razorpay"
        int amount "rupees"
    }
    Review {
        ObjectId id PK, FK "same id as the reservation"
        ObjectId userId FK
        ObjectId listingId FK
        int rating "1 to 5"
        string comment
        string reply "from the host"
    }
    BlockedDate {
        ObjectId id PK
        ObjectId listingId FK
        datetime startDate
        datetime endDate
    }
    Wishlist {
        ObjectId id PK
        ObjectId userId FK
        string name
        ObjectId[] listingIds
        string shareId "only while shared"
    }
```

The diagram shows the most important fields. `BookingOrder` and `OrderRequest` are left out because they have no enforced link to the others.

## Collections in detail

### User

| Field | Meaning |
| --- | --- |
| `email` | Unique. Used to find the person after login |
| `hashedPassword` | Only for people with a password. Scrambled with bcrypt, so the real password is never stored |
| `favouriteIds` | The places this person saved |
| `about`, `work`, `livesIn`, `school`, `hobby`, `funFact`, `languages` | The public profile. Everything is optional |

Visitors only get the fields listed in [`libs/profile.ts`](libs/profile.ts). Email and saved places are not among them.

### CoHost

| Field | Meaning |
| --- | --- |
| `id` | The host's id and the co-host's id joined together, so nobody can be invited twice |
| `hostId`, `userId` | Who invited, and who was invited |
| `accepted` | False until the invited person agrees. Only then do visitors see them |

### Account

Holds the Google and GitHub logins. One person can have several. The pair of `provider` and `providerAccountId` is unique, so one Google login can't belong to two people.

### Listing

| Field | Meaning |
| --- | --- |
| `images` | Up to 10 photo addresses. The first is the cover |
| `imageSrc` | The cover again. Older places have only this one |
| `locationValue` | Two-letter country code, such as `IN` |
| `price` | Whole rupees per night |
| `weekendPrice` | Optional price for Friday and Saturday nights |
| `cleaningFee` | Optional, once per stay |
| `fees` | Up to five other fees. Each has a `name`, an `amount`, and `perNight` (yes, or once per stay) |
| `discounts` | Up to five discounts. Each has the `nights` it starts from and the `percent` it takes off the nights |
| `roomCount`, `bathroomCount`, `guestCount` | How big the place is |
| `city`, `neighbourhood`, `beds`, `amenities` | Optional details from the host |
| `checkInTime`, `checkOutTime` | Optional, for example `14:00` |
| `petsAllowed`, `smokingAllowed`, `partiesAllowed` | Yes, no, or empty when the host didn't say |
| `version` | Goes up with every booking and closed period. Two at the same moment collide on it, so they can't both succeed. Places without one count as 0 |
| `pin` | Exact spot as latitude and longitude. Empty when the host hasn't placed one |

### Reservation and Payment

They are always created together: either both are saved or neither is. `totalPrice` is stored so that a booking keeps its price when the host changes the price later. `cleaningFee`, `fees` and `discount` are already part of it, and are stored to show the price breakdown.

A reservation is deleted when it is cancelled. The `BookingOrder` stays, so there is still a record of the payment.

### Review

A review uses **the same `id` as its reservation**. Two documents can't share an `id`, so a stay can never have two reviews. The average rating is worked out when it is needed and isn't stored.

`cleanliness`, `location` and `value` are optional ratings from 1 to 5. `reply` is the host's public answer, and `repliedAt` is when it was written.

### BlockedDate

Days when the host doesn't take guests. The dates work like those of a reservation: `endDate` is the first open day again.

### Wishlist

`listingIds` are the places in the list. They are also in the owner's `favouriteIds`, which holds everything saved. `shareId` is a random code in the public link, and is empty when the list isn't shared.

### BookingOrder

Remembers what happened to each Razorpay order, so the same payment can't make two bookings.

| Status | Meaning |
| --- | --- |
| `booked` | The booking was made |
| `rejected` | The dates were taken or the place was gone. The payment is refunded |
| `refunded` | Cancelled, with the money returned |
| `cancelled` | Cancelled too late for a refund |

### OrderRequest

Remembers which order a guest already got, so asking again doesn't create a second one. The `id` is the guest's id and a random key from their browser joined together, so nobody can use another person's key. It also holds the place, dates and price of the request. `orderId` is empty while Razorpay is still being asked. Requests older than a day are deleted when the next guest starts a payment.

## Saving a booking safely

A **transaction** is a group of changes that all happen or don't happen at all.

```mermaid
flowchart TD
    A["Start transaction"] --> B["Raise the version of this place"]
    B --> C{"Order already handled?"}
    C -->|Yes| D["Return the earlier result"]
    C -->|No| E{"Dates still free?"}
    E -->|No| F["Save order as rejected"] --> R["Refund after the transaction"]
    E -->|Yes| G["Save reservation"] --> H["Save payment"] --> I["Save order as booked"]
    B -.->|"another booking at the same moment"| T["Undo and try again, up to 8 times"]
    T -.-> A
```

Transactions need a MongoDB **replica set**. Atlas always has one.

## What happens on delete

```mermaid
flowchart LR
    U["Delete a user"] --> AC["Accounts"]
    U --> L["Listings"]
    U --> RS["Reservations"]
    U --> P["Payments"]
    U --> RV["Reviews"]
    U --> CH["Co-host links"]
    U --> W["Wishlists"]
    L --> BD["Closed days"]
    L --> RS
    L --> RV
    RS --> P
    RS --> RV
```

Everything the arrows point to is deleted as well. Prisma does this, not MongoDB. If you delete something by hand in Atlas, the connected documents stay behind.

The app itself never deletes users. It refuses to delete a place that has upcoming bookings.

## Unique values

| Collection | Unique field | Why |
| --- | --- | --- |
| All | `id` | Every document can be found. Also stops double reviews, repeated orders and repeated requests |
| `User` | `email` | One account per email |
| `Account` | `provider` + `providerAccountId` | One owner per login |
| `Payment` | `reservationId` | One payment per stay |

## Fields that are never loaded by default

[`libs/prismadb.ts`](libs/prismadb.ts) leaves out three fields from every query, so they can't reach the browser by mistake:

- `User.hashedPassword`, loaded only when checking a password
- `Listing.pin`, loaded only in `actions/getPin.ts`, which decides who may see it
- `Listing.version`, loaded only in `libs/booking.ts`

## Good to know

- **Money** is stored in whole rupees. Razorpay counts in paise, so amounts are multiplied by 100 when sent.
- **Dates:** `endDate` is the checkout day. The night before it is the last one booked, so another guest can arrive that day.
- **Saved places** are a plain list of ids. If a place is deleted, its id stays in the list and is ignored.

## Changing the schema

1. Edit `prisma/schema.prisma`.
2. Run `bunx prisma generate`, then restart `bun dev`.
3. If you added a unique field or an index, also run `bunx prisma db push`.

MongoDB doesn't need a migration for new fields. Old documents simply don't have them, so make new fields optional (`?`), a list, or give them a default.

**A useful next step:** add indexes on `Reservation.listingId`, `Reservation.userId`, `Review.listingId` and `Listing.userId`. Without them MongoDB reads the whole collection, which gets slow once there is a lot of data.
