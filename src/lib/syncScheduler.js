let syncInterval = null;

export function startSyncScheduler() {
  // Clear existing interval if any
  if (syncInterval) {
    clearInterval(syncInterval);
  }

  // Sync every 5 seconds
  syncInterval = setInterval(async () => {
    try {
      const response = await fetch('http://localhost:3000/api/sync-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const result = await response.json();
      
      if (response.ok) {
        console.log('Sync successful:', result);
      } else {
        console.error('Sync failed:', result);
      }
    } catch (error) {
      console.error('Sync error:', error.message);
    }
  }, 5000); // 5 seconds

  console.log('Sync scheduler started');
}

export function stopSyncScheduler() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log('Sync scheduler stopped');
  }
}