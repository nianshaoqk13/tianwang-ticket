#!/bin/bash
# 生成自签证书（开发/内网用）
set -e

CERT_DIR="$(dirname "$0")/../certs"
mkdir -p "$CERT_DIR"

openssl req -x509 -nodes -days 365 \
  -newkey rsa:2048 \
  -keyout "$CERT_DIR/server.key" \
  -out "$CERT_DIR/server.crt" \
  -subj "/CN=tianwang.local/O=TianwangTicket/C=CN"

echo "✅ 证书已生成: $CERT_DIR/"
echo "   server.key + server.crt"
