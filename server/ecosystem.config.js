module.exports = {
  apps: [
    {
      name: 'tianwang-api',
      script: 'dist/main.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: '../logs/pm2-error.log',
      out_file: '../logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      // 健康检查
      health_check: {
        interval: 30000,
        url: 'http://localhost:3000/api/health',
        max_consecutive_failures: 3,
      },
    },
  ],
};
