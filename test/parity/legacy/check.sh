#!/bin/sh
# Checks the legacy services running under the profile `legacy`: the fixed clock as the PHP CLI
# and as an FPM pool answers it, and one bundle stylesheet that /docs links, through legacy-web.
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

# The status is written after the body, on the last line. A status of 400 or more fails the check,
# and the failure names the status and prints the whole application dev log, where the
# exception of that request is written.
docs=$(curl --silent --show-error -H 'Accept: text/html' -w '\n%{http_code}' http://127.0.0.1:8080/docs)
status=$(printf '%s\n' "$docs" | tail -n 1)
test "$status" -lt 400 || {
  echo "/docs answers $status"
  compose exec -T legacy-php cat /var/www/var/log/dev.log || true
  exit 1
}
asset=$(printf '%s\n' "$docs" | grep -o '/bundles/[^"?]*\.css' | head -n 1)
test -n "$asset" || { echo "/docs links no bundle stylesheet"; exit 1; }
curl --fail --silent --output /dev/null "http://127.0.0.1:8080$asset"
