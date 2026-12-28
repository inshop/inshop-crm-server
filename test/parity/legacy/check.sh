#!/bin/sh
# Checks the legacy services running under the profile `legacy`: the fixed clock as the PHP CLI,
# as an FPM pool and as the database's current_date answers it; the anonymous /docs answer through legacy-web (401 with a Basic
# challenge, the old API's sign-in); and the Swagger UI stylesheet that assets:install wrote.
set -eu

compose() {
  docker compose --profile legacy "$@"
}

now=$(compose exec -T legacy-php php -r 'echo date("Y-m-d");')
test "$now" = 2026-01-15 || { echo "the PHP CLI clock reads $now"; exit 1; }

# A FastCGI request to the FPM pool itself, for clock-probe.php outside the app. nginx routes
# no request to that file.
fpm=$(compose exec -T legacy-php sh -c \
  'SCRIPT_NAME=/clock-probe.php SCRIPT_FILENAME=/opt/legacy/clock-probe.php REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9000')
fpm_now=$(printf '%s\n' "$fpm" | tail -n 1 | tr -d '\r')
test "$fpm_now" = 2026-01-15 || { echo "the FPM pool clock reads $fpm_now"; exit 1; }

db_now=$(compose exec -T legacy-db psql -U api -d api -tAc 'select current_date')
test "$db_now" = 2026-01-15 || { echo "the database clock reads $db_now"; exit 1; }

# /docs sits behind the old API's HTTP basic sign-in. An anonymous request must get 401 with a
# Basic challenge; the check sends no credentials. The headers are printed on a failure.
docs_headers=$(curl --silent --show-error -D - -o /dev/null http://127.0.0.1:8080/docs)
docs_status=$(printf '%s\n' "$docs_headers" | head -n 1 | cut -d ' ' -f 2)
test "$docs_status" = 401 || { echo "/docs answers $docs_status, not 401"; printf '%s\n' "$docs_headers"; exit 1; }
printf '%s\n' "$docs_headers" | grep -q -i '^www-authenticate: basic' \
  || { echo "/docs sends no Basic challenge"; printf '%s\n' "$docs_headers"; exit 1; }

# The Swagger UI stylesheet that assets:install wrote into public/bundles, served by legacy-web
# from the shared volume.
curl --fail --silent --output /dev/null http://127.0.0.1:8080/bundles/apiplatform/swagger-ui/swagger-ui.css
