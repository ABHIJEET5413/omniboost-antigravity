import { createApp } from './app.js';
import { createSeededStore } from './db/seed.js';

const port = Number(process.env.PORT || 3000);
const db = createSeededStore();
const server = createApp(db);

server.listen(port, () => {
  console.log(`SaaS billing service listening on http://127.0.0.1:${port}`);
});
