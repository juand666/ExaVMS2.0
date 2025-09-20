#!/bin/bash

# ExaVMS 2.0 Deployment Script
echo "🚀 Deploying ExaVMS 2.0..."

# Build the Docker images
echo "📦 Building Docker images..."
docker compose build

# Start the services
echo "🏃 Starting services..."
docker compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Check if services are running
echo "🔍 Checking service status..."
docker compose ps

echo "✅ Deployment complete!"
echo "🌐 Web interface: http://localhost:8080"
echo "🔧 API: http://localhost:8081"
echo ""
echo "Default login credentials:"
echo "  Admin: admin / admin123"
echo "  User: usuario / usuario123"
echo ""
echo "To stop the services: docker compose down"
echo "To view logs: docker compose logs -f"