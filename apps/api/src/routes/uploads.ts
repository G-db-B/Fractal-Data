import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse';
import xlsx from 'xlsx';
import { addOrUpdateDataset } from './datasets';

const router = Router();

const dataDir = path.join(process.cwd(), '..', '..', 'data');
const uploadsDir = path.join(dataDir, 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const date = new Date().toISOString().slice(0, 10);
    const id = uuidv4();
    const dest = path.join(uploadsDir, date, id);
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    req.body.id = id;
    req.body.relPath = path.join(date, id);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `original${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.tsv', '.xls', '.xlsx'];
    const ext = path.extname(file.originalname);
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

router.post('/', upload.array('files'), (req, res) => {
  const files = (req.files as Express.Multer.File[]).map(file => ({
    id: req.body.id,
    originalName: file.originalname,
    ext: path.extname(file.originalname),
    size: file.size,
    createdAt: new Date().toISOString(),
    relPath: req.body.relPath,
  }));
  res.json(files);
});

router.get('/', (req, res) => {
  const files = fs.readdirSync(uploadsDir).flatMap(date => {
    const dateDir = path.join(uploadsDir, date);
    return fs.readdirSync(dateDir).map(id => {
      const fileDir = path.join(dateDir, id);
      const originalFile = fs.readdirSync(fileDir).find(f => f.startsWith('original'));
      if (!originalFile) return null;
      const stats = fs.statSync(path.join(fileDir, originalFile));
      return {
        id,
        originalName: originalFile,
        ext: path.extname(originalFile),
        size: stats.size,
        createdAt: stats.birthtime.toISOString(),
        relPath: path.join(date, id),
      };
    });
  }).filter(Boolean);
  res.json(files);
});

router.get('/:id/preview', (req, res) => {
  const { id } = req.params;
  const fileInfo = findFileById(id);
  if (!fileInfo) {
    return res.status(404).send('File not found');
  }

  const filePath = path.join(uploadsDir, fileInfo.relPath, `original${fileInfo.ext}`);
  const fileContent = fs.createReadStream(filePath);

  if (['.csv', '.tsv'].includes(fileInfo.ext)) {
    const parser = parse({
      delimiter: [',', ';', '\t'],
      to: 20,
    });
    const rows: any[] = [];
    parser.on('readable', () => {
      let row;
      while ((row = parser.read()) !== null) {
        rows.push(row);
      }
    });
    parser.on('end', () => {
      const headers = rows.shift() || [];
      res.json({ headers, rows });
    });
    fileContent.pipe(parser);
  } else if (['.xls', '.xlsx'].includes(fileInfo.ext)) {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1, range: 'A1:Z21' });
    const headers = data.shift() || [];
    res.json({ headers, rows: data });
  } else {
    res.status(400).send('Unsupported file type for preview');
  }
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const fileInfo = findFileById(id);
  if (!fileInfo) {
    return res.status(404).send('File not found');
  }
  const dirToDelete = path.join(uploadsDir, fileInfo.relPath);
  fs.rmSync(dirToDelete, { recursive: true, force: true });
  res.status(204).send();
});

router.post('/:id/move', (req, res) => {
  const { id } = req.params;
  const { folder, newName } = req.body;
  const fileInfo = findFileById(id);
  if (!fileInfo) {
    return res.status(404).send('File not found');
  }

  const oldDir = path.join(uploadsDir, fileInfo.relPath);
  const newDate = folder || fileInfo.relPath.split('/')[0];
  const newDir = path.join(uploadsDir, newDate, id);
  if (!fs.existsSync(newDir)) {
    fs.mkdirSync(newDir, { recursive: true });
  }

  const oldPath = path.join(oldDir, `original${fileInfo.ext}`);
  const newFileName = newName ? `${newName}${fileInfo.ext}` : `original${fileInfo.ext}`;
  const newPath = path.join(newDir, newFileName);

  fs.renameSync(oldPath, newPath);
  if (oldDir !== newDir) {
    fs.rmdirSync(oldDir);
  }

  res.json({
    ...fileInfo,
    originalName: newFileName,
    relPath: path.join(newDate, id),
  });
});

router.post('/:id/materialize', (req, res) => {
  const { id } = req.params;
  const { datasetName } = req.body;
  const fileInfo = findFileById(id);
  if (!fileInfo) {
    return res.status(404).send('File not found');
  }

  const filePath = path.join(uploadsDir, fileInfo.relPath, `original${fileInfo.ext}`);
  const datasetId = uuidv4();
  const datasetDir = path.join(dataDir, 'datasets', datasetId);
  if (!fs.existsSync(datasetDir)) {
    fs.mkdirSync(datasetDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const snapshotPath = path.join(datasetDir, `snapshot-${timestamp}.jsonl`);
  const writeStream = fs.createWriteStream(snapshotPath);

  let rowsWritten = 0;

  const processRow = (row: any) => {
    writeStream.write(JSON.stringify(row) + '\n');
    rowsWritten++;
  };

  if (['.csv', '.tsv'].includes(fileInfo.ext)) {
    const parser = parse({
      delimiter: [',', ';', '\t'],
      columns: true,
    });
    fs.createReadStream(filePath).pipe(parser);
    parser.on('data', processRow);
    parser.on('end', () => {
      writeStream.end();
      const dataset = {
        id: datasetId,
        name: datasetName,
        createdAt: new Date().toISOString(),
        lastSnapshot: `snapshot-${timestamp}.jsonl`,
      };
      addOrUpdateDataset(dataset);
      res.json({ datasetId, snapshotPath, rowsWritten });
    });
  } else if (['.xls', '.xlsx'].includes(fileInfo.ext)) {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);
    data.forEach(processRow);
    writeStream.end();
    const dataset = {
      id: datasetId,
      name: datasetName,
      createdAt: new Date().toISOString(),
      lastSnapshot: `snapshot-${timestamp}.jsonl`,
    };
    addOrUpdateDataset(dataset);
    res.json({ datasetId, snapshotPath, rowsWritten });
  } else {
    res.status(400).send('Unsupported file type for materialization');
  }
});

function findFileById(id: string) {
  const dateDirs = fs.readdirSync(uploadsDir);
  for (const date of dateDirs) {
    const idDirs = fs.readdirSync(path.join(uploadsDir, date));
    if (idDirs.includes(id)) {
      const fileDir = path.join(uploadsDir, date, id);
      const originalFile = fs.readdirSync(fileDir).find(f => f.startsWith('original'));
      if (!originalFile) return null;
      const stats = fs.statSync(path.join(fileDir, originalFile));
      return {
        id,
        originalName: originalFile,
        ext: path.extname(originalFile),
        size: stats.size,
        createdAt: stats.birthtime.toISOString(),
        relPath: path.join(date, id),
      };
    }
  }
  return null;
}

export default router;
