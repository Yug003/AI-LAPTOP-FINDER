# 💻 Laptop Finder AI

An intelligent, AI-powered laptop comparison and recommendation web application built with Next.js, Prisma, and OpenAI. Find the perfect laptop based on your budget, needs, and preferences with personalized AI guidance.

## ✨ Features

- 🤖 **AI Chat Assistant** - Get personalized laptop recommendations through natural conversation
- 🔍 **Smart Search** - Filter laptops by price range, purpose (gaming, office, student, etc.)
- 📊 **Comparison Dashboard** - Side-by-side detailed comparison of multiple laptops
- 💡 **AI-Powered Rankings** - Intelligent explanations and rankings tailored to your needs
- 🎯 **Purpose-Based Filtering** - Student, Office, Travel, Gaming, Creator, Developer presets
- 🗄️ **PostgreSQL + Prisma** - Robust database with type-safe ORM
- 🎨 **Modern UI** - Built with Tailwind CSS and Framer Motion animations

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| **Framework** | Next.js 14 (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Animations** | Framer Motion |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **AI** | OpenAI API (GPT-4) |
| **Deployment** | Vercel |
| **Icons** | Lucide React |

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

## 🚀 Deployment

### Vercel (Recommended)

1. **Import Repository**
   ```bash
   vercel
   ```

2. **Configure Environment Variables** in Vercel Dashboard:
   - `OPENAI_API_KEY` - Your OpenAI API key
   - `DATABASE_URL` - PostgreSQL connection string

3. **Deploy to Production**
   ```bash
   vercel --prod
   ```

**Live Demo:** [https://laptop-finder.vercel.app](https://laptop-finder-rb7acsf8g-yug-rao-waghmares-projects.vercel.app)

---

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 👤 Author

Built with ❤️ by the Laptop Finder AI team

---

**Note:** This project requires valid API keys and database credentials. Never commit `.env` files to version control.
