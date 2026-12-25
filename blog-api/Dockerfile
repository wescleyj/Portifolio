FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

# cwebp makes the light copies of article images.
RUN apk add --no-cache libwebp-tools && cwebp -version

WORKDIR /app
COPY server.mjs articles.mjs ./

# The data volume belongs to uid 1001. With all capabilities dropped, root cannot write to it.
RUN mkdir -p /data && chown 1001:1001 /data
USER 1001:1001

EXPOSE 3001
CMD ["node", "server.mjs"]
