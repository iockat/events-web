#!/bin/sh
set -e

require() {
  key="$1"
  value="$2"
  if [ -z "$value" ]; then
    echo "Missing required env var: $key" >&2
    exit 1
  fi
}

require "PAGE_BRAND" "$PAGE_BRAND"
require "EVENTS_ENDPOINT" "$EVENTS_ENDPOINT"
require "STREAM_ENDPOINT" "$STREAM_ENDPOINT"
require "PAGE_TITLE" "$PAGE_TITLE"

escape() {
  printf '%s' "$1" | sed -e 's/[\/&]/\\&/g'
}

events_endpoint_escaped=$(escape "$EVENTS_ENDPOINT")
stream_endpoint_escaped=$(escape "$STREAM_ENDPOINT")
page_title_escaped=$(escape "$PAGE_TITLE")
page_brand_escaped=$(escape "$PAGE_BRAND")

sed \
  -e "s|__EVENTS_ENDPOINT__|${events_endpoint_escaped}|g" \
  -e "s|__STREAM_ENDPOINT__|${stream_endpoint_escaped}|g" \
  -e "s|__PAGE_TITLE__|${page_title_escaped}|g" \
  -e "s|__PAGE_BRAND__|${page_brand_escaped}|g" \
  /www/index.template.html > /www/index.html

exec httpd -f -p 8080 -h /www
