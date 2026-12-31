#!/usr/bin/env bash
# Brings the texts of the docs, that are of https://github.com/Carla-repos/docs: ./get.sh [folder of that repository]
# They are changed there, and not here: its tool/check_docs.py runs each one of the examples
set -euo pipefail
cd "$(dirname "$0")"
for book in carla stdlib morgana runa eva sake; do
    if [ $# -gt 0 ]; then cp -f "$1/assets/docs/$book.md" .
    else curl -fsSL "https://raw.githubusercontent.com/Carla-repos/docs/main/assets/docs/$book.md" -o "$book.md.new" && mv -f "$book.md.new" "$book.md"; fi
done
../check.py     # the ones in the other languages may need a change too
