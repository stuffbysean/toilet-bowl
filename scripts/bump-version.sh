#!/bin/sh
# Stamp a new version into index.html so phones download fresh JS/CSS after a deploy.
# GitHub Pages lets browsers cache JS/CSS for 4 hours; new ?v= URLs skip that cache.
# Run before committing a design or code change: sh scripts/bump-version.sh
set -e
cd "$(dirname "$0")/.."
v=$(date +%Y%m%d%H%M)
sed -i.bak -E "s/\?v=[0-9]+/?v=$v/g" index.html && rm index.html.bak
echo "version $v"
