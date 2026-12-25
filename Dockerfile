FROM node:20-slim AS builder
WORKDIR /app
ARG NEXT_PUBLIC_ADMIN_API_URL=https://admin-api.nebron.live
ARG NEXT_PUBLIC_WEB_URL=https://app.nebron.live
ENV NEXT_PUBLIC_ADMIN_API_URL=$NEXT_PUBLIC_ADMIN_API_URL
ENV NEXT_PUBLIC_WEB_URL=$NEXT_PUBLIC_WEB_URL
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3002
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./
EXPOSE 3002
CMD ["npm", "run", "start"]
