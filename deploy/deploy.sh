#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

previous_build="$(mktemp -d)"
cp -a public/build/. "$previous_build/"

restore_build() {
    mkdir -p public/build
    cp -a "$previous_build/." public/build/
    echo "Deploy failed. The previous build was restored." >&2
}
trap restore_build ERR

git pull --ff-only
composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
php artisan config:clear
php artisan route:clear
npm ci --no-audit --no-fund
npm run build
php artisan migrate --force
php artisan optimize

rm -rf "$previous_build"
