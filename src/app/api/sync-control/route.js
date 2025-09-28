import { NextResponse } from 'next/server';
import { startSyncScheduler, stopSyncScheduler } from '@/lib/syncScheduler';

export async function POST(request) {
  try {
    const { action } = await request.json();

    if (action === 'start') {
      startSyncScheduler();
      return NextResponse.json({ message: 'Sync scheduler started' });
    } else if (action === 'stop') {
      stopSyncScheduler();
      return NextResponse.json({ message: 'Sync scheduler stopped' });
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to control sync', details: error.message },
      { status: 500 }
    );
  }
}