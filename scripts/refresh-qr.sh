#!/bin/bash
# refresh-qr.sh — 每小时刷新体验版小程序码
# 通过 getwxacodeunlimit API 生成，永不过期

cd /opt/tianwang-ticket
node scripts/refresh-qr.js >> logs/qr-refresh.log 2>&1
