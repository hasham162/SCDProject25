# Use a lightweight Node.js image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files and install dependencies in production mode
COPY package*.json ./
RUN npm install --production

# Copy the rest of the project files
COPY . .

# Set environment to production
ENV NODE_ENV=production

# Start the app
CMD ["node", "main.js"]
