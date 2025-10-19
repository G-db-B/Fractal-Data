'use client';

import { useState, useEffect } from 'react';

interface Dataset {
  id: string;
  name: string;
  createdAt: string;
  lastSnapshot: string;
}

interface PreviewData {
  rows: any[];
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);

  useEffect(() => {
    fetch('/api/v1/datasets')
      .then(res => res.json())
      .then(setDatasets);
  }, []);

  const handlePreview = async (dataset: Dataset) => {
    setSelectedDataset(dataset);
    const res = await fetch(`/api/v1/datasets/${dataset.id}/preview`);
    const data = await res.json();
    setPreviewData(data);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Datasets</h1>
      <table className="w-full">
        <thead>
          <tr>
            <th>Name</th>
            <th>Created At</th>
            <th>Last Snapshot</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {datasets.map(dataset => (
            <tr key={dataset.id}>
              <td>{dataset.name}</td>
              <td>{new Date(dataset.createdAt).toLocaleString()}</td>
              <td>{dataset.lastSnapshot}</td>
              <td>
                <button onClick={() => handlePreview(dataset)}>Preview</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {previewData && selectedDataset && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-4 rounded">
            <h2 className="text-xl font-bold mb-2">{selectedDataset.name}</h2>
            <pre>{JSON.stringify(previewData.rows, null, 2)}</pre>
            <button onClick={() => setPreviewData(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
