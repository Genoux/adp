import { BACKEND_URL } from '@/app/lib/api';

async function postPhase(path: string, roomID: number): Promise<void> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/${path}?roomID=${roomID}`, {
      method: 'POST',
    });
    if (!response.ok) {
      throw new Error(`POST /api/${path} failed with ${response.status}`);
    }
  } catch (error) {
    console.error(error);
  }
}

export const setWaiting = (roomID: number) => postPhase('waiting', roomID);
export const setPlanning = (roomID: number) => postPhase('planning', roomID);
export const setDraft = (roomID: number) => postPhase('draft', roomID);
export const userTrigger = (roomID: number) => postPhase('usertrigger', roomID);
export const setFinish = (roomID: number) => postPhase('done', roomID);
