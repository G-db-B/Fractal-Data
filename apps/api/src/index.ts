import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';

const app = express();
const port = process.env.PORT || 4000;

import routes from './routes';
import v1Routes from './routes/v1';

// Enable CORS for development
app.use(cors({ origin: 'http://localhost:3000' }));

// Create data directories if they don't exist
const dataDir = path.join(process.cwd(), '..', '..', 'data');
const uploadsDir = path.join(dataDir, 'uploads');
const datasetsDir = path.join(dataDir, 'datasets');

[uploadsDir, datasetsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.use('/api', routes);
app.use('/v1', v1Routes);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
