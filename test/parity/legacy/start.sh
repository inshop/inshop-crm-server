#!/bin/sh
# Starts the old API's PHP-FPM. Puts the dependencies back into the code path, makes this
# start's secrets and JWT keys, writes the settings, installs the bundle assets into the public
# files that legacy-web serves, and then runs php-fpm. Secrets are never logged.
set -eu

APP=/var/www
DEPS=/opt/legacy-deps
KEYS="$APP/config/jwt"

rm -rf "$APP/vendor"
cp -a "$DEPS/vendor" "$APP/vendor"
cp "$DEPS/composer.lock" "$APP/composer.lock"

mkdir -p "$KEYS" "$APP/var/cache" "$APP/var/log" "$APP/var/files"

JWT_PASSPHRASE=$(openssl rand -hex 32)
export JWT_PASSPHRASE
openssl genpkey -algorithm RSA -aes256 -pass env:JWT_PASSPHRASE \
  -pkeyopt rsa_keygen_bits:4096 -out "$KEYS/private.pem"
openssl pkey -in "$KEYS/private.pem" -passin env:JWT_PASSPHRASE \
  -pubout -out "$KEYS/public.pem"

APP_SECRET=$(openssl rand -hex 32)
cat > "$APP/.env" <<EOF
APP_ENV=dev
APP_DEBUG=1
APP_SECRET=$APP_SECRET
DATABASE_DRIVER=pdo_pgsql
DATABASE_HOST=legacy-db
DATABASE_PORT=5432
DATABASE_NAME=api
DATABASE_USER=api
DATABASE_PASSWORD=
DATABASE_URL='postgresql://api@legacy-db:5432/api?serverVersion=13&charset=utf8'
JWT_PASSPHRASE=$JWT_PASSPHRASE
CLIENT_URL=http://localhost:8080
CORS_ALLOW_ORIGIN='^https?://localhost(:[0-9]+)?$'
MAILER_DSN=smtp://legacy-mail:1025
EOF

# The bundle assets (Swagger UI and the rest) are installed here, not at build: the install boots
# the app, and its settings exist only from this point.
php bin/console assets:install public

chown -R www-data:www-data "$APP/var" "$KEYS" "$APP/.env"
chown www-data:www-data "$KEYS/private.pem" "$KEYS/public.pem"
chmod 0400 "$KEYS/private.pem" "$APP/.env"

exec php-fpm
