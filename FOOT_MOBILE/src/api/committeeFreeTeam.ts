import { Platform } from 'react-native';

import { post, put, upload } from '@/api/client';
import type { CommitteeTournamentTeam } from '@/api/committeeTournaments';

// Teams the committee registers itself, e.g. one that signed up by phone.

const teams = (id: number) => `/committee/tournaments/${id}/teams`;

export const createFreeTeam = (id: number, name: string, phone: string | null) =>
  post<{ data: CommitteeTournamentTeam[] }>(`${teams(id)}/free`, { name, manager_phone: phone });

export async function updateFreeTeam(
  id: number,
  teamId: number,
  { name, city, phone, logoUri }: { name?: string; city?: string | null; phone?: string | null; logoUri?: string | null },
): Promise<unknown> {
  const path = `${teams(id)}/${teamId}`;
  if (!logoUri) return put(path, { name, city, manager_phone: phone });

  const form = new FormData();
  // PHP reads a multipart body only on POST, so the PUT is spoofed
  form.append('_method', 'PUT');
  if (name) form.append('name', name);
  if (city !== undefined) form.append('city', city ?? '');
  if (phone !== undefined) form.append('manager_phone', phone ?? '');
  if (Platform.OS === 'web') {
    form.append('logo', await (await fetch(logoUri)).blob(), 'logo.jpg');
    return post(path, undefined, { formData: form });
  }
  form.append('logo', { uri: logoUri, name: 'logo.jpg', type: 'image/jpeg' } as unknown as Blob);
  return upload(path, form);
}
