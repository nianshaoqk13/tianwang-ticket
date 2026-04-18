#!/bin/bash
# 天网工单系统 - 数据库自动备份脚本
# 每日备份，保留最近30天

BACKUP_DIR="/opt/tianwang-ticket/backups"
DATE=$(date +%Y%m%d_%H%M%S)
KEEP_DAYS=30

mkdir -p "$BACKUP_DIR"

# 备份数据库
sudo -u postgres pg_dump tianwang > "$BACKUP_DIR/tianwang_$DATE.sql" 2>/dev/null

if [ $? -eq 0 ]; then
    gzip "$BACKUP_DIR/tianwang_$DATE.sql"
    echo "[$(date)] Backup OK: tianwang_$DATE.sql.gz ($(du -h "$BACKUP_DIR/tianwang_$DATE.sql.gz" | cut -f1))"
    find "$BACKUP_DIR" -name "tianwang_*.sql.gz" -mtime +$KEEP_DAYS -delete
    echo "[$(date)] Cleaned backups older than $KEEP_DAYS days"
    echo "[$(date)] Current backups: $(ls -1 $BACKUP_DIR/tianwang_*.sql.gz 2>/dev/null | wc -l) files"
else
    echo "[$(date)] Backup FAILED!" >&2
    exit 1
fi
