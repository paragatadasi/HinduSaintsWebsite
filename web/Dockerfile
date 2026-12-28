# This site as a container. Where it stands and what it needs to start: docs/going-live.md
#   docker build --build-arg FEEDBACK_URL=<address of the inbox> .

FROM node:22-alpine AS build
WORKDIR /site
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Whether there is an inbox decides if the pages have a form. Its key is needed only to start.
ARG FEEDBACK_URL
RUN npm run build && npm prune --omit=dev && rm -rf .next/cache && mkdir -p .next/cache/images

FROM node:22-alpine
WORKDIR /site
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
# The texts in content/ are read while the site runs, too.
COPY --from=build --chown=node:node /site ./
USER node
EXPOSE 3000
# Pictures in the sizes somebody asked for. On a volume they outlive a release.
VOLUME /site/.next/cache/images
HEALTHCHECK --start-period=10s CMD wget -q -O /dev/null http://127.0.0.1:3000/robots.txt || exit 1
CMD ["node_modules/.bin/next", "start", "--port", "3000"]
