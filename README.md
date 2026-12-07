# Everleaf AI

> *"Every great story begins with a recommendation."*

Everleaf AI is a warm, editorial-style digital library and intelligent book recommendation platform built with React, Vite, Tailwind CSS, Express, a custom Machine Learning recommendation engine (TF-IDF + Cosine Similarity, User-User Collaborative Filtering, and Hybrid Blending), and **Ask BookWise**, a database-grounded Gemini AI librarian.

## Key Features

- **Editorial Design System**: Warm cream (`#F7F0E6`), terracotta (`#B9674B`), sage green (`#74866A`), burgundy (`#722F43`), dusty rose (`#E7BFC0`), soft gold (`#D5B77A`), and dark espresso (`#382A26`), paired with **Playfair Display** headings and **Poppins** body text.
- **Discovery & Catalog**: Search by title, author, genre, or theme; filter by genre, language, rating, and publication era; sort by popularity, highest rating, or newest releases; quick-view modal and full book details with reviews and TF-IDF similar books.
- **Machine Learning Recommendation Engine (`server/mlEngine.ts`)**:
  - **Content-Based Filtering**: Weighted TF-IDF vectorization (`smooth_idf` + sublinear TF scaling) and L2-normalized cosine similarity across genres, authors, keywords, moods, reading styles, descriptions, and summaries.
  - **Collaborative Filtering**: Mean-centered User-User cosine similarity across ratings and reading shelves with shrinkage weighting.
  - **Hybrid Recommendation**: Dynamically blends Content-Based and Collaborative scores based on each reader's interaction depth, returning transparent match scores and explanations.
- **Personalized Onboarding**: 5-step wizard capturing favourite genres, authors, languages, favourite books, and preferred reading styles.
- **Ask BookWise (`server/bookwise.ts`)**: Floating natural-language AI librarian powered by `@google/genai` (`gemini-4-hydrogen`) that queries and strictly verifies recommendations against the live catalog—never inventing titles or authors—and renders clickable book cards directly inside chat.
- **My Library & Reader Dashboard**: Manage *Want to Read*, *Currently Reading* (with progress slider), *Completed* (with inline ratings & reviews), *Favourites*, *Reading History*, and Recharts visualizations of reading activity and favourite genres.
- **Admin Panel**: Protected by server-side administrator authentication (supporting `ADMIN_PASSCODE` or a secure one-time first-run claim form) with catalog CRUD (add, edit, delete books), review moderation, user management, and activity analytics.

## Database Collections (`server/db.ts` & `server/types.ts`)

Persisted atomically in `./data/everleaf-db.json` with structured collections mirroring MongoDB document models:
- `users`
- `books`
- `userPreferences`
- `ratings`
- `reviews`
- `readingLists`
- `readingHistory`

## Setup & Execution

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Environment variables**:
   Configure `.env` (see `.env.example`):
   - `GEMINI_API_KEY`: Server-side Gemini API key for Ask BookWise.
   - `ADMIN_PASSCODE` *(optional)*: Sets the Admin Panel passcode. If omitted, you can claim the initial admin password directly via the inline first-run form in the Admin Panel.
3. **Run in development (port 3000)**:
   ```bash
   npm run dev
   ```
4. **Build and run for production**:
   ```bash
   npm run build
   npm start
   ```
