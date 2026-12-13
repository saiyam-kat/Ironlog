import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

dotenv.config({ override: true });

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

async function bootstrap() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 [IronLog API] Server running on http://localhost:${PORT}`);
  });
}

bootstrap();
