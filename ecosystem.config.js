module.exports = {
  apps: [
    {
      name: 'simdik-web',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
        PORT: 3102
      }
    },
    {
      name: 'simdik-wa',
      script: './node_modules/tsx/dist/cli.mjs',
      args: 'wa-server.ts',
      interpreter: 'node',
      watch: false,
      ignore_watch: ['wa_sessions', 'node_modules', '.git'],
      env: {
        NODE_ENV: 'production',
        PORT: 3202
      }
    }
  ]
};
