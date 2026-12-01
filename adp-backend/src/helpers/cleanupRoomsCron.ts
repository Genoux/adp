import { parseExpression } from 'cron-parser';
import { subHours } from 'date-fns';
import * as cron from 'node-cron';
import { store } from '../store';

const ROOM_AGE_LIMIT_HOURS = 24;
const CRON_EXPRESSION = '0 0 * * *';

export async function cleanupOldRooms() {
  try {
    const deleted = await store.deleteRoomsCreatedBefore(
      subHours(new Date(), ROOM_AGE_LIMIT_HOURS)
    );
    console.log(`Room cleanup completed, deleted ${deleted.length} room(s)`);
  } catch (error) {
    console.error('Error in cleanupOldRooms:', error);
  }
}

// The host sleeps when idle, so the nightly run can be skipped; cleaning on
// boot as well keeps old rooms from piling up.
export function startRoomCleanupService() {
  cleanupOldRooms();
  cron.schedule(CRON_EXPRESSION, cleanupOldRooms);
  console.log(
    `Room cleanup service started. Next run: ${parseExpression(CRON_EXPRESSION).next().toString()}`
  );
}
