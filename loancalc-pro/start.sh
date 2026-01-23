#!/bin/bash

# LoanCalc Pro - Easy Start Script

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║              LoanCalc Pro - Quick Start                  ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker Desktop:"
    echo "   https://www.docker.com/products/docker-desktop"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed."
    exit 1
fi

echo "✓ Docker is installed"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  IMPORTANT: Edit .env and change JWT_SECRET before production!"
    echo ""
fi

echo "🚀 Starting LoanCalc Pro..."
echo ""

# Start Docker Compose
docker-compose up -d

echo ""
echo "⏳ Waiting for services to start..."
sleep 5

# Initialize database
echo ""
echo "🗄️  Initializing database..."
docker-compose exec -T app npm run init-db

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║              ✅ LoanCalc Pro is Running!                  ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║                                                           ║"
echo "║  🌐 Application:  http://localhost                        ║"
echo "║  🔧 API:          http://localhost:3001                   ║"
echo "║  💚 Health:       http://localhost:3001/health            ║"
echo "║                                                           ║"
echo "║  📖 Full docs:    See README.md                           ║"
echo "║  🚀 Quick guide:  See QUICKSTART.md                       ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "  1. Open http://localhost in your browser"
echo "  2. Click 'Get Started' to create an account"
echo "  3. Start calculating loans!"
echo ""
echo "To stop: docker-compose down"
echo "To view logs: docker-compose logs -f"
echo ""
