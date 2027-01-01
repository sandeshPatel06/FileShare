#!/usr/bin/env bash
set -e

echo "Building Cloudflare Pages proxy bundle..."
mkdir -p dist
cp scripts/_worker.js dist/_worker.js
rm -f dist/index.html

if [ -d "public" ]; then
  cp -r public/* dist/ 2>/dev/null || true
  if [ -d "public/.well-known" ]; then
    cp -r public/.well-known dist/.well-known
  fi
  cp public/_headers dist/_headers 2>/dev/null || true
fi

echo "Cloudflare Pages build successfully generated in dist/"
