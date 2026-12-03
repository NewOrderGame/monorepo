FROM node:22-bookworm-slim AS game

WORKDIR /app

RUN corepack enable && corepack prepare yarn@1.22.22 --activate

COPY package.json yarn.lock ./
COPY packages ./packages

RUN yarn install --frozen-lockfile

COPY tsconfig.json ./
COPY deploy/citadel/start-game.sh /start-game.sh
RUN chmod +x /start-game.sh
RUN yarn workspace @newordergame/common build

ARG REACT_APP_NOG_CORE_URL
ARG REACT_APP_NOG_USER_POOL_ID
ARG REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID
ARG REACT_APP_NOG_USER_POOL_REGION

ENV REACT_APP_NOG_CORE_URL=$REACT_APP_NOG_CORE_URL
ENV REACT_APP_NOG_USER_POOL_ID=$REACT_APP_NOG_USER_POOL_ID
ENV REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID=$REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID
ENV REACT_APP_NOG_USER_POOL_REGION=$REACT_APP_NOG_USER_POOL_REGION
ENV NODE_OPTIONS=--max-old-space-size=2048
ENV DISABLE_ESLINT_PLUGIN=true

RUN yarn workspace @newordergame/ui build

CMD ["/start-game.sh"]

FROM nginx:alpine AS web

COPY deploy/citadel/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=game /app/packages/ui/build /usr/share/nginx/html
