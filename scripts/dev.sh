#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f ../tools/env.sh ]; then . ../tools/env.sh; fi
export NEXT_PUBLIC_USE_MOCKS=true
npm run dev
