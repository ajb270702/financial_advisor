FROM node:22-alpine

USER root

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.json ./

RUN npm install

COPY . .

RUN npm install -g typescript

RUN tsc

EXPOSE 8080

CMD ["node", "src/server.js"]