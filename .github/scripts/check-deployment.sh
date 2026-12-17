#!/usr/bin/env bash
# Probes a live InboxBeacon deployment. Read-only: it never records an open or
# changes data. Usage:
#   .github/scripts/check-deployment.sh website [https://inboxbeacon.app]
#   .github/scripts/check-deployment.sh worker  [https://api.inboxbeacon.app]
set -uo pipefail

target="${1:?usage: check-deployment.sh website|worker [base-url]}"
failures=0

# Retries a few times: a new deployment can take a moment to reach every edge.
check() {
  local name="$1"
  shift
  for attempt in 1 2 3; do
    if output=$("$@" 2>&1); then
      echo "ok    $name"
      return
    fi
    [ "$attempt" -lt 3 ] && sleep 10
  done
  echo "FAIL  $name: $output"
  failures=$((failures + 1))
}

# status <url> <expected-code> [curl args...]: the response code matches.
status() {
  local url="$1" want="$2"
  shift 2
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@" "$url")
  [ "$got" = "$want" ] || { echo "expected $want, got $got"; return 1; }
}

# header <url> <header-regex> [curl args...]: a response header matches.
header() {
  local url="$1" pattern="$2"
  shift 2
  local headers
  headers=$(curl -s -o /dev/null -D - --max-time 15 "$@" "$url" | tr -d '\r')
  grep -qiE -- "$pattern" <<<"$headers" || { echo "no header matching /$pattern/"; return 1; }
}

# body <url> <text>: the response body contains the text.
body() {
  local content
  content=$(curl -s --max-time 15 "$1")
  grep -qF -- "$2" <<<"$content" || { echo "body has no \"$2\""; return 1; }
}

case "$target" in
  website)
    base="${2:-https://inboxbeacon.app}"
    for path in / /docs/introduction/ /docs/install/ /docs/use-cases/ /privacy/ /support/ /sitemap.xml /robots.txt /og-image.png /favicon.svg /favicon.ico /favicon-96x96.png; do
      check "GET $path is 200" status "$base$path" 200
    done
    check "/docs/ redirects to the introduction" header "$base/docs/" '^location: (https://[^/]+)?/docs/introduction/$'
    check "/docs/ redirect is a 301" status "$base/docs/" 301
    check "unknown page is 404" status "$base/this-page-does-not-exist/" 404
    check "Content-Security-Policy allows only own scripts" header "$base/" "^content-security-policy:.*script-src 'self'"
    check "Add to Chrome links to the store" body "$base/" 'https://chromewebstore.google.com/detail/inboxbeacon/'
    ;;
  worker)
    base="${2:-https://api.inboxbeacon.app}"
    token=$(printf 'a%.0s' $(seq 1 43))
    check "robots.txt disallows crawling" body "$base/robots.txt" 'Disallow: /'
    # HEAD is answered but never recorded as an open (see apps/worker/src/app.ts).
    check "tracking image answers HEAD with 200" status "$base/o/$token.gif" 200 -I
    check "tracking image is a GIF" header "$base/o/$token.gif" '^content-type: image/gif' -I
    check "tracking image is never cached" header "$base/o/$token.gif" '^cache-control: no-store' -I
    check "API refuses requests without a credential" status "$base/v1/events" 401
    check "unknown path is 404" status "$base/this-path-does-not-exist" 404
    ;;
  *)
    echo "unknown target: $target (use website or worker)"
    exit 2
    ;;
esac

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed for $target at $base"
  exit 1
fi
echo "All $target checks passed at $base"
