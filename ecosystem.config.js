const path = require('path');

module.exports = {
  apps: [{
    name: 'deciderai',
    script: 'src/server.ts',
    interpreter: path.resolve(__dirname, 'backend', 'node_modules', '.bin', 'tsx'),
    cwd: path.resolve(__dirname, 'backend'),
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
  }],
};
