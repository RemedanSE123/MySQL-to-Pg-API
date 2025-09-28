'use client';

import { useState, useEffect } from 'react';

export default function SyncControl() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState('');

  const startSync = async () => {
    try {
      setIsSyncing(true);
      setSyncStatus('Starting sync scheduler...');
      
      const response = await fetch('/api/sync-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'start' }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSyncStatus('Sync scheduler started successfully');
        setIsSyncing(true);
      } else {
        setSyncStatus(`Failed to start: ${result.error}`);
      }
    } catch (error) {
      setSyncStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const stopSync = async () => {
    try {
      setSyncStatus('Stopping sync scheduler...');
      
      const response = await fetch('/api/sync-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'stop' }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSyncStatus('Sync scheduler stopped successfully');
        setIsSyncing(false);
      } else {
        setSyncStatus(`Failed to stop: ${result.error}`);
      }
   } catch (error) {
      setSyncStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const manualSync = async () => {
    try {
      setSyncStatus('Manual sync started...');
      
      const response = await fetch('/api/sync-data', {
        method: 'POST',
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSyncStatus(`Manual sync completed: ${result.message}`);
        setLastSync(new Date().toLocaleString());
      } else {
        setSyncStatus(`Manual sync failed: ${result.error}`);
      }
    } catch (error) {
      setSyncStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Database Sync Control</h1>
      
      <div className="bg-white shadow rounded-lg p-6">
        <div className="mb-6">
          <p className="text-lg mb-4">
            Status: <span className={isSyncing ? 'text-green-600' : 'text-red-600'}>
              {isSyncing ? 'Syncing Every 5 Seconds' : 'Not Syncing'}
            </span>
          </p>
          <p className="text-gray-600">
            Last Sync: {lastSync || 'Never'}
          </p>
          <p className="text-gray-600 mt-2">
            Current Status: {syncStatus || 'Idle'}
          </p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={startSync}
            disabled={isSyncing}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400"
          >
            Start Auto Sync
          </button>
          
          <button
            onClick={stopSync}
            disabled={!isSyncing}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded disabled:bg-gray-400"
          >
            Stop Auto Sync
          </button>
          
          <button
            onClick={manualSync}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Manual Sync Now
          </button>
        </div>
      </div>
    </div>
  );
}