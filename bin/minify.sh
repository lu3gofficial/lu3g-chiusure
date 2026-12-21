#!/bin/sh
# Rigenera popup.min.js e bar.min.js (da lanciare dopo ogni modifica a popup.js o bar.js, prima del commit).
# Usa esbuild (npx esbuild). Controlla che ogni file minificato resti sotto i 5 KB.
set -e
cd "$(dirname "$0")/.."
ESBUILD=${ESBUILD:-"npx --yes esbuild@0.28.2"}
for f in popup bar; do
	$ESBUILD assets/js/$f.js --minify --target=es2017 --legal-comments=none --outfile=assets/js/$f.min.js --log-level=warning
	size=$(wc -c < assets/js/$f.min.js | tr -d ' ')
	gz=$(gzip -9c assets/js/$f.min.js | wc -c | tr -d ' ')
	echo "$f.min.js: $size byte (gzip $gz)"
	[ "$size" -lt 5120 ] || { echo "ATTENZIONE: $f.min.js supera i 5 KB" >&2; exit 1; }
done
