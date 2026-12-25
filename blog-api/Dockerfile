FROM node:22.24.0-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400

# cwebp makes the light copies of article images.
RUN apk add --no-cache libwebp-tools && cwebp -version

WORKDIR /app
COPY server.mjs articles.mjs ./

# The data volume belongs to uid 1001. With all capabilities dropped, root cannot write to it.
RUN mkdir -p /data && chown 1001:1001 /data
USER 1001:1001

EXPOSE 3001
CMD ["node", "server.mjs"]
