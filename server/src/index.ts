import './utils/loadEnv.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(PORT, () => {
  console.log(`[FocusFlow API] Listening on http://localhost:${PORT}`);
});
