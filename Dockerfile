FROM node:24-alpine

WORKDIR /app
COPY package.json ./
COPY server.js practicum.json ./
COPY public ./public

ENV PORT=3000
ENV HOST=0.0.0.0
EXPOSE 3000

CMD ["node", "server.js"]
