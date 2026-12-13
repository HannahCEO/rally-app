// The application is saved on the phone while it is being filled in,
// so nothing is lost when the person leaves the app to tap the email link.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Draft, emptyDraft } from './application.ts';

const KEY = 'rally.applicationDraft.v1';

export type StoredDraft = { draft: Draft; step: number; readyToSubmit: boolean };

export async function loadDraft(): Promise<StoredDraft> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<StoredDraft>;
      return { draft: { ...emptyDraft, ...v.draft }, step: v.step ?? 1, readyToSubmit: Boolean(v.readyToSubmit) };
    }
  } catch {
    // ignore a broken draft and start fresh
  }
  return { draft: { ...emptyDraft }, step: 1, readyToSubmit: false };
}

export async function saveDraft(v: StoredDraft): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(v));
}

export async function clearDraft(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
