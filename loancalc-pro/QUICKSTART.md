# LoanCalc Pro - Quick Start Guide

Get your loan calculator application running in 5 minutes!

## Prerequisites

Make sure you have Docker and Docker Compose installed:
```bash
docker --version
docker-compose --version
```

If not installed, get Docker Desktop from: https://www.docker.com/products/docker-desktop

## Step 1: Configure Environment

```bash
cd loancalc-pro
cp .env.example .env
```

Edit `.env` and change the JWT_SECRET:
```bash
# Change this line:
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# To something like:
JWT_SECRET=my-secure-random-string-$(date +%s)
```

## Step 2: Start the Application

```bash
docker-compose up -d
```

This will:
- Download required Docker images
- Start PostgreSQL database
- Start the API server
- Start Nginx web server

## Step 3: Initialize the Database

```bash
docker-compose exec app npm run init-db
```

## Step 4: Access the Application

Open your browser and go to:
- **Application:** http://localhost
- **API Health Check:** http://localhost:3001/health

## Step 5: Create Your First Account

1. Click "Get Started" or "Sign Up"
2. Enter your email and password
3. Start calculating loans!

## What You Can Do Now

### Free Tier (No Credit Card Required)
- Calculate monthly payments
- Generate amortization schedules
- Compare up to 5 loan options
- See extra payment impact
- 5 calculations per month

### Try All Features
- Click through each calculator tab
- Generate an amortization schedule
- Compare different loan scenarios
- See how extra payments save you money

## Next Steps

### To Enable Payments (Optional)

1. **Create Stripe Account:** https://stripe.com
2. **Get API Keys:** Dashboard → Developers → API Keys
3. **Add to .env:**
   ```bash
   STRIPE_SECRET_KEY=sk_test_your_key_here
   ```
4. **Create Products in Stripe:**
   - Pro Plan: $15/month
   - Business Plan: $35/month
5. **Add Price IDs to .env**
6. **Restart:** `docker-compose restart app`

See full README.md for detailed Stripe setup.

### To Deploy to Production

**Railway (Easiest):**
1. Sign up at railway.app
2. Click "New Project"
3. Connect your GitHub repo
4. Add PostgreSQL database
5. Set environment variables
6. Deploy!

**Other Options:**
- DigitalOean App Platform
- Heroku
- AWS/GCP/Azure
- Your own VPS

See README.md for detailed deployment guides.

## Troubleshooting

### "Cannot connect to database"
```bash
docker-compose restart db
docker-compose logs db
```

### "Port already in use"
```bash
# Change ports in docker-compose.yml
ports:
  - "8080:80"  # Change from 80 to 8080
  - "3002:3001"  # Change from 3001 to 3002
```

### Frontend not showing
```bash
docker-compose logs nginx
# Make sure frontend files exist
ls -la frontend/
```

### Start fresh
```bash
docker-compose down -v
docker-compose up -d
docker-compose exec app npm run init-db
```

## Commands Cheat Sheet

```bash
# Start application
docker-compose up -d

# Stop application
docker-compose down

# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Rebuild after code changes
docker-compose up -d --build

# Access database
docker-compose exec db psql -U loancalc loancalc_pro

# Backup database
docker-compose exec db pg_dump -U loancalc loancalc_pro > backup.sql

# Stop and remove everything (including data!)
docker-compose down -v
```

## Support

- Read the full README.md for detailed documentation
- Check the API documentation section
- Review troubleshooting section
- Check Docker logs for errors

## Marketing Your App

Once deployed:

1. **SEO:** Add meta tags, create blog content
2. **Social Media:** Share on Twitter, LinkedIn
3. **Product Hunt:** Launch and get feedback
4. **Communities:** Share in finance/real estate forums
5. **Partnerships:** Reach out to financial advisors

Target: 67 Pro users = $1,005/month!

---

Need help? Check README.md for comprehensive documentation.
