#!/bin/bash
# Швидке оновлення: перевірка типів, збірка інтерфейсу, підстановка у встановлену програму
set -e
S="$HOME/mnt/Pidkhid-src"; A="$HOME/mnt/Applications/Forma.app/Contents"
cd "$S"
timeout 170 node node_modules/typescript/bin/tsc --noEmit -p . 
rm -rf /tmp/webout
node node_modules/expo/bin/cli export --platform web --output-dir /tmp/webout > /tmp/exp.log 2>&1 || { tail -20 /tmp/exp.log; exit 1; }
node desktop/fix-paths.js /tmp/webout
mkdir -p /tmp/webout/ex-extra && cp assets/ex-extra/*.webp /tmp/webout/ex-extra/ 2>/dev/null || true
python3 "$S/.tools/repack.py" "$A" /tmp/webout
