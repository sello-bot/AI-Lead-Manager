# 🚀 AI Lead Manager

A production-grade, full-stack lead management system powered by AI. Built with Next.js, Node.js, PostgreSQL, Redis, and OpenAI.

## ✨ Features

### Core Functionality
- 📝 **Lead Management**: Full CRUD operations with filtering, sorting, and search
- 🤖 **AI-Powered Enrichment**: Automatic lead scoring, summarization, and data extraction
- 👥 **Role-Based Access Control**: Admin, Sales Manager, Sales Rep, and Viewer roles
- 📊 **Real-time Analytics**: Dashboard with lead statistics and insights
- 🔔 **Smart Notifications**: Email and Slack alerts for high-value leads
- 💬 **Activity Tracking**: Complete audit trail and comment system
- 🏷️ **Tagging System**: Organize leads with custom tags
- 📤 **Multiple Import Methods**: Web form, API, CSV upload

### Technical Highlights
- 🔄 **Background Workers**: Async processing with BullMQ
- 🔐 **JWT Authentication**: Secure auth with refresh tokens
- 🚦 **Rate Limiting**: Protection against abuse
- 📝 **API Documentation**: RESTful API with validation
- 🐳 **Docker Support**: Complete containerized setup
- 🧪 **Testing Ready**: Structure for unit, integration, and e2e tests
- 📊 **Observability**: Structured logging with Winston

## 🏗️ Architecture

```
Frontend (Next.js) ──> Backend API (Node.js/Express) ──> PostgreSQL
                              ↓
                          Redis Queue
                              ↓
                      Background Workers
                              ↓
                    ┌──────────┴──────────┐
                    ↓                     ↓
              OpenAI API          Notification Services
          (Enrichment/Scoring)      (Email/Slack)
```

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **TailwindCSS** - Styling
- **React Query** - Data fetching and caching
- **Zustand** - State management
- **React Hook Form** - Form handling

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **TypeScript** - Type safety
- **Prisma** - Database ORM
- **PostgreSQL** - Primary database
- **Redis** - Queue and caching
- **BullMQ** - Job processing

### AI & Services
- **OpenAI GPT-4** - Lead enrichment and scoring
- **Nodemailer** - Email notifications
- **Slack Webhooks** - Team notifications

### DevOps
- **Docker & Docker Compose** - Containerization
- **Turborepo** - Monorepo management
- **pnpm** - Package management
- **GitHub Actions** - CI/CD (optional)

## 📦 Project Structure

```
ai-lead-manager/
├── apps/
│   ├── api/              # Backend API
│   │   ├── src/
│   │   │   ├── modules/  # Feature modules
│   │   │   ├── workers/  # Background jobs
│   │   │   ├── config/   # Configuration
│   │   │   └── middleware/
│   │   └── prisma/       # Database schema
│   │
│   └── web/              # Frontend Next.js app
│       ├── app/          # Pages and routes
│       ├── components/   # React components
│       └── lib/          # Utilities
│
├── packages/
│   ├── shared/           # Shared types
│   └── ui/               # Shared components
│
├── docker/               # Docker configs
├── scripts/              # Setup scripts
└── docs/                 # Documentation
```

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** or **20+**
- **Docker Desktop** (running)
- **Git**
- **OpenAI API Key** (for AI features)

### One-Command Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-lead-manager

# Make setup script executable
chmod +x scripts/setup-dev.sh

# Run automated setup
./scripts/setup-dev.sh
```

This will:
1. ✅ Check all prerequisites
2. ✅ Install dependencies
3. ✅ Generate environment variables
4. ✅ Start Docker services
5. ✅ Run database migrations
6. ✅ Seed sample data

### Manual Setup (if preferred)

```bash
# 1. Install dependencies
pnpm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your values

# 3. Start Docker services
docker-compose up -d

# 4. Setup database
cd apps/api
npx prisma generate
npx prisma migrate dev
npm run prisma:seed

# 5. Start development
cd ../..
pnpm dev
```

## 🔑 Environment Variables

Copy `.env.example` to `.env` and configure:

### Required
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - Secret for access tokens (generate with: `openssl rand -base64 64`)
- `JWT_REFRESH_SECRET` - Secret for refresh tokens
- `OPENAI_API_KEY` - OpenAI API key for AI features

### Optional
- `SMTP_*` - Email configuration (SendGrid, Mailgun, etc.)
- `SLACK_WEBHOOK_URL` - Slack notifications
- `CLEARBIT_API_KEY` - Company enrichment

## 📱 Application Access

Once running:

- **Frontend**: http://localhost:3000
- **API**: http://localhost:4000
- **API Health**: http://localhost:4000/health
- **Prisma Studio**: `cd apps/api && npx prisma studio`
- **Redis Commander**: http://localhost:8081 (if enabled)
- **PgAdmin**: http://localhost:8080 (if enabled)

## 👤 Default Test Accounts

```
Admin:
  Email: admin@example.com
  Password: Admin123!

Sales Manager:
  Email: manager@example.com
  Password: Manager123!

Sales Rep:
  Email: rep@example.com
  Password: Rep123!
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user

### Leads
- `GET /api/leads` - List leads (with filters)
- `POST /api/leads` - Create lead
- `GET /api/leads/:id` - Get lead details
- `PATCH /api/leads/:id` - Update lead
- `DELETE /api/leads/:id` - Delete lead
- `POST /api/leads/:id/assign` - Assign lead
- `POST /api/leads/:id/comments` - Add comment
- `GET /api/leads/stats` - Get statistics

### Public API
- `POST /api/leads/public` - Submit lead (requires API key)

## 🤖 AI Features

The system uses OpenAI to:

1. **Extract Information**: Parse unstructured text into structured lead data
2. **Generate Summaries**: Create professional lead summaries
3. **Score Leads**: Rate leads 0-100 based on quality factors
4. **Analyze Sentiment**: Detect positive/neutral/negative sentiment
5. **Suggest Actions**: Recommend next steps for sales team

All AI processing happens asynchronously in background workers.

## 🔄 Background Workers

### Lead Enrichment Worker
- Processes new leads
- Calls OpenAI for scoring and summarization
- Enriches company data
- Triggers notifications

### Notification Worker
- Sends emails via SMTP
- Posts to Slack channels
- Handles retries

## 📊 Development Workflow

```bash
# Start all services
pnpm dev

# View logs
docker-compose logs -f

# Run database migrations
cd apps/api
npx prisma migrate dev

# Open Prisma Studio
npx prisma studio

# Run tests (when implemented)
pnpm test

# Lint code
pnpm lint

# Build for production
pnpm build
```

## 🐛 Troubleshooting

### Port already in use
```bash
# Change ports in docker-compose.yml or kill existing processes
lsof -ti:3000 | xargs kill -9  # Frontend
lsof -ti:4000 | xargs kill -9  # API
lsof -ti:5432 | xargs kill -9  # PostgreSQL
```

### Prisma errors
```bash
cd apps/api
npx prisma generate
npx prisma migrate reset
```

### Docker issues
```bash
docker-compose down -v
docker-compose up -d --build
```

### Worker not processing jobs
```bash
# Check Redis connection
docker-compose exec redis redis-cli ping

# Restart worker
docker-compose restart worker
```

## 📈 Production Deployment

### Recommended Platforms
- **Frontend**: Vercel, Netlify
- **Backend**: Render, Fly.io, Railway, Cloud Run
- **Database**: Supabase, Neon, PlanetScale, AWS RDS
- **Redis**: Upstash, Redis Cloud
- **Monitoring**: Sentry, LogRocket

### Pre-deployment Checklist
- [ ] Update all environment variables
- [ ] Set `NODE_ENV=production`
- [ ] Generate strong JWT secrets
- [ ] Enable database backups
- [ ] Configure CORS properly
- [ ] Set up monitoring
- [ ] Enable rate limiting
- [ ] Review security headers

## 🧪 Testing

```bash
# Unit tests
pnpm test

# E2E tests (when implemented)
pnpm test:e2e

# Test coverage
pnpm test:coverage
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT License - feel free to use this project for your portfolio or commercial purposes.

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Prisma for excellent ORM
- Next.js team for amazing framework
- All open-source contributors

## 📧 Support

For issues or questions:
- Open a GitHub issue
- Check the `/docs` folder for detailed documentation

---

**Built with ❤️ for your portfolio**

*Happy coding! 🚀*

# 🚀 AI Lead Manager

AI-powered lead management system built with Next.js, Node.js, PostgreSQL, and OpenAI.

## Quick Start

1. **Clone and setup:**
```powershell
   git clone <your-repo>
   cd ai-lead-manager
   pnpm install
```

2. **Configure environment:**
```powershell
   Copy-Item .env.example .env
   # Edit .env with your values
```

3. **Start services:**
```powershell
   docker-compose up -d
```

4. **Setup database:**
```powershell
   cd apps\api
   npx prisma migrate dev
   npx prisma generate
   npm run prisma:seed
   cd ..\..
```

5. **Start development:**
```powershell
   pnpm dev
```

6. **Access:**
   - Frontend: http://localhost:3000
   - API: http://localhost:4000
   - Prisma Studio: `cd apps\api && npx prisma studio`

## Default Login

- **Admin:** admin@example.com / Admin123!
- **Manager:** manager@example.com / Manager123!
- **Rep:** rep@example.com / Rep123!

## Tech Stack

- **Frontend:** Next.js 14, TypeScript, TailwindCSS
- **Backend:** Node.js, Express, Prisma
- **Database:** PostgreSQL, Redis
- **AI:** OpenAI GPT-4
- **DevOps:** Docker, Turborepo

## Documentation

See `/docs` folder for detailed documentation.