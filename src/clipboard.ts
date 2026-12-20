type ClipboardWriter = Pick<Clipboard, 'writeText'>;
export type CopyOutcome = 'copied' | 'unavailable' | 'failed';

export async function copyFromNavigator(text: string, browser: Pick<Navigator, 'clipboard'>): Promise<CopyOutcome> {
  try {
    return await copyArtifact(text, browser.clipboard);
  } catch {
    return 'failed';
  }
}

/** Report success only when the browser has accepted the clipboard write. */
export async function copyArtifact(text: string, target?: ClipboardWriter): Promise<CopyOutcome> {
  try {
    if (!target || typeof target.writeText !== 'function') return 'unavailable';
    await target.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
