import { db } from '@/lib/db'
import type { SyncQueueItem, SyncQueueStatus } from '@/types/sync'

export const syncQueueRepository = {
  async enqueue(item: SyncQueueItem): Promise<string> {
    return db.sync_queue.add(item)
  },

  async listPending(limit = 50): Promise<SyncQueueItem[]> {
    return db.sync_queue
      .where('status')
      .equals('pending')
      .limit(limit)
      .sortBy('createdAt')
  },

  async updateStatus(
    id: string,
    status: SyncQueueStatus,
    lastError: string | null = null,
  ): Promise<void> {
    const item = await db.sync_queue.get(id)
    if (!item) return

    await db.sync_queue.update(id, {
      status,
      lastError,
      attempts: status === 'failed' ? item.attempts + 1 : item.attempts,
    })
  },

  async remove(id: string): Promise<void> {
    await db.sync_queue.delete(id)
  },

  async countPending(): Promise<number> {
    return db.sync_queue.where('status').equals('pending').count()
  },
}
