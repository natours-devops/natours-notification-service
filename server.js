const dotenv = require('dotenv');
const { loadSecrets } = require('./utils/secretsManager');

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

if (process.env.NODE_ENV !== 'production') {
  dotenv.config({ path: './config.env' });
}
let server;

async function start() {
  await loadSecrets();
  const app = require('./app');
  const { poll } = require('./utils/sqsConsumer');

  const port = process.env.PORT || 3005;
  server = app.listen(port, () => {
    console.log(`Notification Service running on port ${port}`);
    // Start SQS consumer in background after credentials have loaded.
    poll().catch((err) => console.error('SQS consumer crashed:', err.message));
  });
}

process.on('unhandledRejection', (err) => {
  console.error(err.name, err.message);
  if (server) server.close(() => process.exit(1));
  else process.exit(1);
});

start().catch(() => {
  console.error('Notification Service startup failed');
  process.exit(1);
});
