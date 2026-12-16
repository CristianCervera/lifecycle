import { api } from './api';

/** Opens a private PDF in a new tab (the window is opened first so popup blockers allow it). */
export async function openPdf(path: string) {
  const win = window.open('', '_blank');
  try {
    const blob = await api.pdf(path);
    const url = URL.createObjectURL(blob);
    if (win) win.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    win?.close();
    throw err;
  }
}

/** Downloads a private PDF with the given file name. */
export async function downloadPdf(path: string, filename: string) {
  const url = URL.createObjectURL(await api.pdf(path));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
