# LoanCalc Pro - Docker Image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy backend package files
COPY backend/package*.json ./backend/

# Install backend dependencies
WORKDIR /app/backend
RUN npm install --production

# Copy backend code
COPY backend/ ./

# Copy frontend
WORKDIR /app
COPY frontend/ ./frontend/

# Expose port
EXPOSE 3001

# Set working directory to backend
WORKDIR /app/backend

# Start command
CMD ["node", "server.js"]
