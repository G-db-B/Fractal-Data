import { Router } from 'express';
import fs from 'fs';
import path from 'path';

const router = Router();

const dataDir = path.join(process.cwd(), '..', '..', 'data');
const datasetsDir = path.join(dataDir, 'datasets');
const metaPath = path.join(dataDir, 'meta.json');

let datasets: any[] = [];
if (fs.existsSync(metaPath)) {
  datasets = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
}

router.get('/', (req, res) => {
  res.json(datasets);
});

router.get('/:id/preview', (req, res) => {
  const { id } = req.params;
  const dataset = datasets.find(d => d.id === id);
  if (!dataset) {
    return res.status(404).send('Dataset not found');
  }

  const snapshotPath = path.join(datasetsDir, dataset.id, dataset.lastSnapshot);
  if (!fs.existsSync(snapshotPath)) {
    return res.status(404).send('Snapshot not found');
  }

  const lines = fs.readFileSync(snapshotPath, 'utf-8').split('\n').slice(0, 20);
  const rows = lines.map(line => JSON.parse(line));
  res.json({ rows });
});

export function addOrUpdateDataset(dataset: any) {
  const existingIndex = datasets.findIndex(d => d.id === dataset.id);
  if (existingIndex > -1) {
    datasets[existingIndex] = dataset;
  } else {
    datasets.push(dataset);
  }
  fs.writeFileSync(metaPath, JSON.stringify(datasets, null, 2));
}

export default router;
