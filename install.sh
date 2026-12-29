#!/usr/bin/env bash
set -e
DEST="${1:-$HOME/.claude/skills}"
mkdir -p "$DEST"
cp -r "$(dirname "$0")/skills/chakma-language" "$DEST/"
echo "Chakma skill installed to $DEST/chakma-language"
echo "Now your AI agent can speak Chakma."
