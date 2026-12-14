type ClipboardWriter = Pick<Clipboard, 'writeText'>;
export type CopyOutcome = 'copied' | 'unavailable' | 'failed';

/** Report success only when the browser has accepted the clipboard write. */
export async function copyArtifact(text: string, target?: ClipboardWriter): Promise<CopyOutcome> {
  if (!target || typeof target.writeText !== 'function') return 'unavailable';
  try {
    await target.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
