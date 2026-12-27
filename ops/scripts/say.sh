#!/bin/bash
say()   { printf '\033[36m›\033[0m %s\n' "$1"; }
ok()    { printf '\033[32m✓\033[0m %s\n' "$1"; }
stop()  { printf '\033[31m✗\033[0m %s\n' "$1"; exit 1; }
would() { printf '\033[33m·\033[0m would: %s\n' "$1"; }
