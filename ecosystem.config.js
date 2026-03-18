module.exports = {
  apps: [
    {
      name: 'cahaya-qolbu-web',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
        PORT: 3102
      }
    },
    {
      name: 'cahaya-qolbu-whatsapp',
      script: 'npx',
      args: 'tsx wa-server.ts',
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3103
      }
    }
  ]
};
