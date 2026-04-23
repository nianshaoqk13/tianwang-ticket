#!/bin/bash
# Auto-refresh experience version QR code
# Run via cron: 0 * * * * /opt/tianwang-ticket/scripts/refresh-qr.sh

cd /opt/tianwang-ticket
OUTPUT='server/uploads/mini-app-experience.png'

/usr/local/bin/miniprogram-ci preview   --project-path ./mini-app   --private-key-path ./certs/private.wx7dfb1f347ecbb518.key   --appid wx7dfb1f347ecbb518   --upload-version 3.3.2   --qrcode-output-dest $OUTPUT   --qrcode-format image   --robot 1 > /dev/null 2>&1

echo "$(date): QR refreshed" >> logs/qr-refresh.log
