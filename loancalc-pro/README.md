# LoanCalc Pro

A modern, professional loan amortization calculator web application. Calculate payments, generate amortization schedules, compare loans, and export professional PDF reports.

## Features

### Core Functionality
- **Payment Calculator** - Calculate monthly loan payments instantly
- **Amortization Schedules** - Generate detailed payment schedules with principal/interest breakdown
- **Loan Comparison** - Compare multiple loan options side-by-side
- **Extra Payment Impact** - See how extra payments affect your loan
- **PDF Exports** - Generate professional PDF reports (Pro/Business plans)
- **Save & Share** - Save calculations and share with unique links

### User Experience
- Clean, modern interface inspired by Stripe and Linear
- Instant calculations with real-time updates
- Mobile-responsive design
- Interactive charts and visualizations
- Professional data tables

### Business Features
- User authentication and registration
- Subscription tiers (Free, Pro, Business)
- Stripe payment integration
- Usage tracking and limits
- Secure data storage

## Technology Stack

### Backend
- Node.js + Express
- PostgreSQL database
- JWT authentication
- Stripe for payments
- PDFKit for PDF generation

### Frontend
- Vanilla JavaScript (no framework dependencies)
- Chart.js for visualizations
- Modern CSS with CSS variables
- Mobile-first responsive design

### Infrastructure
- Docker & Docker Compose
- Nginx for production serving
- PostgreSQL for data storage

## Getting Started

### Prerequisites
- Docker and Docker Compose installed
- (Optional) Node.js 18+ for local development
- (Optional) Stripe account for payment processing

### Quick Start with Docker

1. **Clone and navigate to the project:**
   ```bash
   cd loancalc-pro
   ```

2. **Create environment file:**
   ```bash
   cp .env.example .env
   # Edit .env and update the JWT_SECRET at minimum
   ```

3. **Start the application:**
   ```bash
   docker-compose up -d
   ```

4. **Initialize the database:**
   ```bash
   docker-compose exec app npm run init-db
   ```

5. **Open your browser:**
   - Frontend: http://localhost
   - API: http://localhost:3001
   - Health check: http://localhost:3001/health

### Local Development Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Set up PostgreSQL:**
   ```bash
   # Using Docker
   docker run -d \
     --name loancalc-db \
     -e POSTGRES_DB=loancalc_pro \
     -e POSTGRES_USER=loancalc \
     -e POSTGRES_PASSWORD=loancalc \
     -p 5432:5432 \
     postgres:15-alpine
   ```

3. **Create .env file:**
   ```bash
   cp .env.example .env
   # Edit with your configuration
   ```

4. **Initialize database:**
   ```bash
   cd backend
   npm run init-db
   ```

5. **Start the backend:**
   ```bash
   npm run dev
   ```

6. **Open the frontend:**
   ```bash
   cd ../frontend
   # Serve with any static file server, e.g.:
   python3 -m http.server 3000
   # Or use VS Code Live Server
   ```

7. **Access the application:**
   - Frontend: http://localhost:3000
   - API: http://localhost:3001

## Stripe Integration (Optional)

To enable paid subscriptions:

1. **Create a Stripe account:** https://stripe.com

2. **Get your API keys:**
   - Go to Stripe Dashboard → Developers → API keys
   - Copy your Secret key to `.env` as `STRIPE_SECRET_KEY`

3. **Create products and prices:**
   ```bash
   # In Stripe Dashboard → Products
   # Create two products:

   # 1. Pro Plan - $15/month
   # Copy the Price ID to STRIPE_PRO_PRICE_ID

   # 2. Business Plan - $35/month
   # Copy the Price ID to STRIPE_BUSINESS_PRICE_ID
   ```

4. **Set up webhook:**
   ```bash
   # In Stripe Dashboard → Developers → Webhooks
   # Add endpoint: https://yourdomain.com/api/subscriptions/webhook
   # Events to listen for:
   # - checkout.session.completed
   # - customer.subscription.updated
   # - customer.subscription.deleted

   # Copy webhook signing secret to STRIPE_WEBHOOK_SECRET
   ```

5. **Update frontend URL:**
   ```bash
   # In .env
   FRONTEND_URL=https://yourdomain.com
   ```

6. **Restart the application:**
   ```bash
   docker-compose restart app
   ```

## Subscription Tiers

### Free
- 5 calculations per month
- Basic loan calculator
- Amortization schedules
- Save calculations (limited)

### Pro ($15/month)
- Unlimited calculations
- All calculator types
- PDF exports
- Save unlimited calculations
- Share calculations
- Priority support

### Business ($35/month)
- Everything in Pro
- White-label option
- Custom branding
- API access
- Team collaboration
- Dedicated support

## API Documentation

### Authentication

**Register:**
```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Login:**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Get Profile:**
```bash
GET /api/auth/me
Authorization: Bearer <token>
```

### Calculations

**Calculate Payment:**
```bash
POST /api/calculations/calculate/payment
Content-Type: application/json

{
  "principal": 250000,
  "annualRate": 5.5,
  "termMonths": 360
}
```

**Generate Amortization Schedule:**
```bash
POST /api/calculations/calculate/amortization
Authorization: Bearer <token>
Content-Type: application/json

{
  "principal": 250000,
  "annualRate": 5.5,
  "termMonths": 360,
  "startDate": "2026-01-01",
  "save": true
}
```

**Compare Loans:**
```bash
POST /api/calculations/calculate/compare
Authorization: Bearer <token>
Content-Type: application/json

{
  "loans": [
    {
      "name": "Option 1",
      "principal": 250000,
      "annualRate": 5.5,
      "termMonths": 360
    },
    {
      "name": "Option 2",
      "principal": 250000,
      "annualRate": 6.0,
      "termMonths": 360
    }
  ],
  "save": false
}
```

**Export PDF:**
```bash
GET /api/calculations/export/:id/pdf
Authorization: Bearer <token>
```

## Deployment

### Production Deployment

1. **Update environment variables:**
   ```bash
   # Set secure values in .env
   JWT_SECRET=<generate-strong-secret>
   NODE_ENV=production
   FRONTEND_URL=https://yourdomain.com
   ```

2. **Build and deploy:**
   ```bash
   docker-compose up -d --build
   ```

3. **Set up SSL (recommended):**
   ```bash
   # Use Let's Encrypt with Certbot
   # Or configure your cloud provider's SSL
   ```

### Deploying to Cloud Providers

#### Railway.app
1. Create new project
2. Add PostgreSQL database
3. Deploy from GitHub
4. Set environment variables
5. Railway will automatically detect and deploy

#### DigitalOcean App Platform
1. Create new app
2. Connect to GitHub repo
3. Add managed PostgreSQL database
4. Configure environment variables
5. Deploy

#### AWS/GCP/Azure
1. Set up container registry
2. Build and push Docker image
3. Set up managed PostgreSQL
4. Deploy to container service (ECS/Cloud Run/Container Instances)
5. Configure load balancer and SSL

## Project Structure

```
loancalc-pro/
├── backend/
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── middleware/       # Authentication middleware
│   ├── utils/            # Calculator engine, PDF generator
│   ├── server.js         # Main server file
│   └── package.json      # Dependencies
├── frontend/
│   ├── css/
│   │   └── styles.css    # All styles
│   ├── js/
│   │   └── app.js        # Application logic
│   └── index.html        # Main HTML file
├── database/             # Database migration files
├── docker-compose.yml    # Docker orchestration
├── Dockerfile            # Container definition
├── nginx.conf            # Nginx configuration
├── .env.example          # Environment template
└── README.md             # This file
```

## Revenue Potential

To reach $1000/month, you need:

- **67 Pro users** at $15/month = $1,005/month
- OR **29 Business users** at $35/month = $1,015/month
- OR a mix (e.g., 40 Pro + 15 Business = $1,125/month)

### Marketing Strategies

1. **SEO Optimization**
   - Target keywords: "loan calculator", "amortization calculator", "mortgage calculator"
   - Write blog posts about loan calculations
   - Create comparison pages

2. **Product Hunt Launch**
   - Prepare a compelling launch post
   - Offer lifetime deals for early adopters
   - Engage with the community

3. **Financial Professional Targeting**
   - LinkedIn outreach to loan officers
   - Partner with real estate agents
   - Target accounting firms

4. **Content Marketing**
   - YouTube tutorials on loan calculations
   - Free tools to attract users
   - Email newsletter with financial tips

5. **Freemium Conversion**
   - Free tier brings users in
   - 5 calculations limit encourages upgrades
   - PDF exports are a strong upgrade incentive

## Maintenance

### Database Backups
```bash
# Backup
docker-compose exec db pg_dump -U loancalc loancalc_pro > backup.sql

# Restore
docker-compose exec -T db psql -U loancalc loancalc_pro < backup.sql
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
```

### Update Application
```bash
git pull
docker-compose down
docker-compose up -d --build
```

## Troubleshooting

### Database connection errors
```bash
# Check if database is running
docker-compose ps

# Restart database
docker-compose restart db

# Check database logs
docker-compose logs db
```

### Frontend not loading
```bash
# Check nginx logs
docker-compose logs nginx

# Ensure frontend files are accessible
ls -la frontend/
```

### API errors
```bash
# Check application logs
docker-compose logs app

# Verify environment variables
docker-compose exec app env | grep -E 'DATABASE_URL|JWT_SECRET'
```

## Security Considerations

1. **Change default secrets** - Update JWT_SECRET in production
2. **Use HTTPS** - Always use SSL/TLS in production
3. **Rate limiting** - Already configured in the API
4. **SQL injection** - Using parameterized queries
5. **XSS protection** - Input sanitization in place
6. **CSRF protection** - JWT tokens instead of cookies

## License

MIT License - Free to use for personal or commercial projects

## Support

For issues or questions:
- Check the troubleshooting section
- Review API documentation
- Check Docker logs for errors

## What's Next?

After deployment, consider:
1. Setting up monitoring (e.g., Sentry for errors)
2. Analytics integration (Google Analytics, Plausible)
3. Email notifications for subscriptions
4. Mobile app version
5. API for third-party integrations
6. White-label customization for Business tier

## Development Roadmap

Future features to consider:
- [ ] Excel export in addition to PDF
- [ ] Loan refinancing calculator
- [ ] Rent vs buy calculator
- [ ] Investment property calculator
- [ ] Multi-currency support
- [ ] Team collaboration features
- [ ] API for developers
- [ ] Mobile apps (React Native)

---

Built with modern web technologies. Ready for production deployment.
