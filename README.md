# PlanZoo — Customer Portal

**PlanZoo** is an event-services marketplace designed exclusively for **customers and event hosts who want to discover, plan, compare, communicate with, book, and pay for event services**.

The Customer Portal provides a modern, premium, visually rich, and highly intuitive celebration marketplace experience.

---

## 🏛️ Architecture Overview

The system is organized into a clean decoupled architecture:

```
PlanZoo/
├── frontend/             # Next.js 14 App Router + React + TypeScript + Vanilla CSS Design System
│   ├── src/
│   │   ├── app/          # Customer Portal Pages
│   │   │   ├── page.tsx            # Premium Marketplace Homepage (Hero, Search, Categories, Featured)
│   │   │   ├── explore/            # Discovery & Filtering (Search, Location, Price, Ratings, Sorting)
│   │   │   ├── categories/         # Categories & Subcategories Directory
│   │   │   ├── vendors/[id]/       # Highly Visual Vendor Profile & Booking Launcher
│   │   │   ├── booking/[vendorId]/ # Multi-Step Booking Flow (Steps 1 to 9)
│   │   │   ├── events/             # My Events Dashboard, Budget Tracker & Checklist
│   │   │   ├── wishlist/           # Saved Vendors & Side-by-Side Comparison Matrix
│   │   │   ├── bookings/           # Contracts & Reservation Lifecycle Management
│   │   │   ├── quotes/             # Itemized Vendor Quotes & Modification Requests
│   │   │   ├── messages/           # Real-Time Customer & Vendor Chat with Embedded Cards
│   │   │   ├── payments/           # Escrow Payments, Wallet, Loyalty Coins & Receipts
│   │   │   ├── reviews/            # 5-Dimensional Post-Event Verified Reviews
│   │   │   ├── notifications/      # Notification Center & Alerts
│   │   │   └── profile/            # Customer Profile, Addresses & Event Preferences
│   │   ├── components/   # UI Components (Navbar, MobileNav, Footer, VendorCard, Modals)
│   │   └── lib/          # API Client & Shared TypeScript Types
│   ├── package.json
│   └── tsconfig.json
│
└── backend/              # NestJS + Node.js REST API
    ├── src/
    │   ├── main.ts       # NestJS Bootstrap with CORS & Global Prefix (/api)
    │   ├── app.module.ts # Root Module importing all feature domains
    │   ├── data/         # Realistic Mock Database & Seeds
    │   ├── categories/   # Categories & Subcategories API
    │   ├── vendors/      # Vendor Discovery, Filters, Recommendations API
    │   ├── events/       # Event Budget Tracking & Checklist API
    │   ├── bookings/     # Booking Lifecycle & Invoice API
    │   ├── quotes/       # Vendor Quotes & Proposals API
    │   ├── payments/     # Transactions, Wallet, Coupons & Receipts API
    │   ├── reviews/      # 5-Dimensional Customer Reviews API
    │   ├── chat/         # Messaging Threads & Real-Time Chat API
    │   ├── wishlist/     # Wishlist Collections & Comparison API
    │   ├── notifications/# Notifications Center API
    │   └── users/        # Customer Profile & Preferences API
    ├── package.json
    └── tsconfig.json
```

---

## 🚀 Running the Project Locally

### 1. Backend (NestJS API on port 4000)
```bash
cd backend
npm install
npm run start:dev
```
API endpoint base: `http://localhost:4000/api`

### 2. Frontend (Next.js Customer Portal on port 3000)
```bash
cd frontend
npm install
npm run dev
```
Customer portal URL: `http://localhost:3000`

---

## 🎨 Feature Implementations

1. **Design Philosophy & Visual Aesthetics**:
   - Modern typography (`Plus Jakarta Sans`, `Outfit`), large visual cards, rounded corners (`16px`-`28px`), glassmorphism, subtle layered elevations, celebration color palette with warm accents, skeleton loaders, and responsive layouts across Desktop, Tablet, and Mobile.

2. **Customer Navigation**:
   - Sticky desktop navigation: Logo, Home, Explore, Categories, Events, Offers, Wishlist, Bookings, Messages, Notifications dropdown, Profile avatar, and primary CTA **"Plan Your Event"**.
   - Mobile bottom navigation: Home, Explore, Bookings, Messages, Profile.

3. **Intelligent Marketplace Homepage**:
   - Hero: *"Everything You Need to Celebrate, All in One Place."*
   - Intelligent search component with What, Location, Date, Guests, and Budget selectors.
   - Interactive PlanZoo AI Event Planning assistant that generates budget allocations in 60 seconds.
   - Curated category cards with vendor counts and trending handpicked professionals.

4. **Event Categories**:
   - Full subcategory listings for Venues, Food & Catering, Photography, Decoration, Entertainment, Beauty & Fashion, and Other Services.

5. **Discovery & Explore Page (`/explore`)**:
   - Search by keyword, City filter, Category tabs, Date picker, Guest capacity, Price range slider, 4.5+ / 4.8+ rating toggles, Verified badge filter, and Offers toggle.
   - Sorting by Recommended, Most Popular, Highest Rated, Price Low-to-High, Price High-to-Low, Nearest, and Most Booked.

6. **Vendor Details Profile (`/vendors/[id]`)**:
   - Image gallery cover with thumbnail selection, badges, About story, Service list, Packages with itemized inclusions, Portfolio showcase with video preview, Amenities, Policies, Accordion FAQs, 5-dimensional verified customer reviews, and Similar Vendor recommendations.

7. **Multi-Step Booking Wizard (`/booking/[vendorId]`)**:
   - 9-step booking journey: Service ➔ Package ➔ Date/Time ➔ Event & Host Details ➔ Add-ons & Notes ➔ Price Breakdown ➔ Coupon Redemption (`CELEBRATE5000`) ➔ Payment (UPI/Card/NetBanking/Wallet) ➔ Confirmation with Confetti, Booking Code (`PLZ-2026-XXXX`), and printable GST Invoice Modal.

8. **My Events (`/events`)**:
   - Multi-event switcher, Budget tracker (Total budget, Spent, Remaining, Pending payments), progress meters, and interactive checklist tasks with completion toggles and cost tracking.

9. **Wishlist & Vendor Comparison Matrix (`/wishlist`)**:
   - Collections organization, item removal, and side-by-side comparison matrix comparing pricing, capacity, ratings, amenities, and policies.

10. **Bookings & Invoices (`/bookings`)**:
    - Status badges (Inquiry, Quote Received, Payment Pending, Confirmed, Completed, Cancelled), balance payment, direct chat jump, and invoice viewer.

11. **Quotes (`/quotes`)**:
    - Itemized proposal review, Accept & Pay Advance, Reject, and Request Modification modal.

12. **Customer Chat (`/messages`)**:
    - Real-time conversation interface with Customer, Vendor, and System message styling, Rich Quote Embed Cards, and Payment Request Cards.

13. **Payments & Rewards (`/payments`)**:
    - Escrow Wallet balance, PlanZoo Loyalty Coins (5% back), Saved coupons gallery with 1-click copy, and official GST receipt vouchers.

14. **Customer Reviews (`/reviews`)**:
    - Dimensional ratings: Quality, Communication, Value, Punctuality, and Professionalism.

15. **Notifications (`/notifications`) & Profile (`/profile`)**:
    - Alerts filtered by category, mark all as read, host profile management, and notification preferences.
