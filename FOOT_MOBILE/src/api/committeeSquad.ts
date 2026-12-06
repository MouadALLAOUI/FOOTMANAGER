import { Platform } from 'react-native';

import { patch, post, upload } from '@/api/client';
import type { Position } from '@/utils/squad';

const squad = (id: string, teamId: string) => `/committee/tournaments/${id}/teams/${teamId}/squad`;

/** `created` is false when the team already has a player of that name. */
export const addSquadPlayer = (id: string, teamId: string, body: { name: string; number: number | null; position: Position }) =>
  post<{ created: boolean; message?: string }>(squad(id, teamId), body);

export interface PlayerChanges {
  name: string;
  number: number | null;
  position: string | null;
  photoUri?: string | null;
}

export async function updateSquadPlayer(id: string, teamId: string, playerId: number, { photoUri, ...fields }: PlayerChanges): Promise<unknown> {
  const path = `${squad(id, teamId)}/${playerId}`;
  if (!photoUri) return patch(path, fields);

  const form = new FormData();
  for (const [field, value] of Object.entries(fields)) form.append(field, value == null ? '' : String(value));
  if (Platform.OS === 'web') {
    form.append('photo', await (await fetch(photoUri)).blob(), 'photo.jpg');
    return post(path, undefined, { formData: form });
  }
  form.append('photo', { uri: photoUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  return upload(path, form);
}
