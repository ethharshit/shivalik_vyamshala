FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

EXPOSE 4000

# Use cluster mode to utilize all CPU cores
# Override with CLUSTER_WORKERS env var (e.g., =1 for single process)
CMD ["node", "src/cluster.js"]
