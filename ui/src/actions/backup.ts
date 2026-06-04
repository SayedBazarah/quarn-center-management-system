import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Owner-only full-database backup. Download goes through axios (not a plain
// link) so the Bearer token is sent; the blob is then saved to the device.
// ----------------------------------------------------------------------

/** Download a full backup file to the user's device (mobile or desktop). */
export async function downloadBackup(): Promise<void> {
  const res = await axios.get<Blob>(endpoints.backup, { responseType: 'blob' });

  // Prefer the server-provided filename; fall back to a timestamped one.
  const disposition = (res.headers as any)?.['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename="?([^"]+)"?/);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const filename = match?.[1] ?? `quran-backup-${stamp}.json`;

  const url = window.URL.createObjectURL(res.data);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

/** Restore the database from a previously downloaded backup file. */
export async function restoreBackup(file: File): Promise<{ restored: Record<string, number> }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await axios.post(`${endpoints.backup}/restore`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}
