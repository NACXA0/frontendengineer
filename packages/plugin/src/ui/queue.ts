export interface QueueItem {
  id: string;
  label: string;
  confidence: number;
}

export function batchAcceptClicks(itemCount: number, batchSize = 10): number {
  if (itemCount <= 0) return 0;
  return Math.ceil(itemCount / batchSize);
}
