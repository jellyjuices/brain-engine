#!/bin/bash
CONFIG_ENV="${BRAIN_CONFIG:-$HOME/.config/brain}/env"
[ -f "$CONFIG_ENV" ] && . "$CONFIG_ENV"
ENGINE="${BRAIN_ENGINE:-$(cd "$(dirname "$0")/../.." && pwd)}"
exec "${NODE:-node}" --disable-warning=ExperimentalWarning "$ENGINE/engine/bin/brain.ts" doctor
