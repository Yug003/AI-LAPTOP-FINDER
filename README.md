# Laptop Finder AI Pro

A full-stack Next.js application for finding and comparing laptops using AI-powered recommendations.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM
- **AI**: OpenAI API for intelligent recommendations

## Features

- 🏠 **Home Page**: Search laptops by price range and purpose with AI-powered recommendations
- 🔄 **Compare**: Side-by-side laptop comparison
- 📊 **Dashboard**: User dashboard for saved laptops and preferences
- 💬 **Chat**: AI-powered chat assistant for personalized recommendations
- 🤖 **AI Recommendations**: Get AI-generated explanations and rankings for laptops

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- PostgreSQL database
- OpenAI API key

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Set up your environment variables:

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/laptopfinder?schema=public"
OPENAI_API_KEY="your_openai_api_key_here"
```

3. Initialize the database:

```bash
npx prisma generate
npx prisma db push
```

4. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: Your OpenAI API key (required for AI recommendations)

## Project Structure

```
├── app/                 # Next.js App Router pages
│   ├── api/            # API routes
│   │   ├── laptops/    # Laptops search endpoint
│   │   └── recommend/  # AI recommendation endpoint
│   ├── page.tsx        # Home page
│   ├── compare/        # Compare page
│   ├── dashboard/      # Dashboard page
│   ├── chat/           # Chat page
│   └── layout.tsx      # Root layout
├── components/          # React components
│   └── Navbar.tsx      # Navigation bar
├── data/               # Data files
│   └── laptops.json    # Laptop database
├── lib/                # Utility functions
│   └── prisma.ts       # Prisma client instance
└── prisma/             # Prisma schema
    └── schema.prisma   # Database schema
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma Client
- `npm run db:push` - Push schema to database
- `npm run db:studio` - Open Prisma Studio

## API Endpoints

### GET /api/laptops
Search and filter laptops by price range and purpose.

**Query Parameters:**
- `minPrice` (required): Minimum price
- `maxPrice` (required): Maximum price
- `purpose` (optional): Purpose filter (student, office, travel, gaming, creator, developer)

**Response:** Returns top 15 laptops sorted by rating

### POST /api/recommend
Get AI-powered recommendations with explanations.

**Request Body:**
```json
{
  "minPrice": 500,
  "maxPrice": 2000,
  "purpose": "gaming"
}
```

**Response:** Returns AI-ranked laptops with explanations

## Database

The project uses Prisma as the ORM. The schema is defined in `prisma/schema.prisma`. You can manage the database using Prisma CLI commands or Prisma Studio.

## Deployment

Vercel (recommended)
1) Create a new Vercel project and import this repo
2) Set Environment Variables: `OPENAI_API_KEY`, `DATABASE_URL`
3) Build Command: `npm run build` (default)
4) Output Directory: `.next` (default)
5) Framework Preset: Next.js

vercel.json is included to enforce defaults.

The application uses the Next.js App Router with TypeScript. Pages are created in the `app` directory, and components are in the `components` directory. Tailwind CSS is used for styling.
