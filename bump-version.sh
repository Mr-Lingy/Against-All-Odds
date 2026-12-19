#!/bin/sh
# Usage: ./bump-version.sh 20261220a
# Changes the ?v= tag on every CSS/JS link in every page. Run it (and commit) whenever you
# change a .js, .css or questions file, so browsers fetch the new files instead of cached copies.
[ -z "$1" ] && { echo "usage: $0 <new-version-tag>"; exit 1; }
find . -name '*.html' -not -path './.git/*' -exec sed -i -E "s/\?v=[0-9a-z]+\"/?v=$1\"/g" {} +
echo "Version tag is now $1"
