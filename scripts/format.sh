#!/bin/bash

set -euo pipefail

ROOT_DIR=$(git rev-parse --show-toplevel)
readonly ROOT_DIR

# Prettier expands the glob internally; pkgmgr forwards it without a shell.
exec prettier -w "$ROOT_DIR/**/*.{html,css,js,ts}"
