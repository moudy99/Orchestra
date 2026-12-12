#!/usr/bin/env bash
set -euo pipefail
cd "$RUNNER_TEMP"
curl --fail --silent --show-error --location --retry 2 --max-time 180 \
  https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-x64.tar.gz \
  -o opencode.tar.gz
echo "44fb9fb3de611c98ea42a1f5b5fc016952044f69afafd392b86f867b64291def  opencode.tar.gz" | sha256sum --check -
tar -xzf opencode.tar.gz
./opencode --version
