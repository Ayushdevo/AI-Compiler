import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyFromNavigator, type CopyOutcome } from '../clipboard';

interface CopyArtifactButtonProps {
  text: string;
  label: string;
  fallback: string;
  className?: string;
}

export default function CopyArtifactButton({ text, label, fallback, className }: CopyArtifactButtonProps) {
  const [state, setState] = useState<CopyOutcome | 'idle' | 'copying'>('idle');
  const request = useRef(0);
  useEffect(() => {
    setState('idle');
    return () => { request.current++; };
  }, [text]);

  const copy = async () => {
    const attempt = ++request.current;
    setState('copying');
    const result = await copyFromNavigator(text, navigator);
    if (request.current === attempt) setState(result);
  };

  const message = state === 'unavailable' ? `Clipboard unavailable. ${fallback}`
    : state === 'failed' ? `Could not copy. ${fallback}`
      : state === 'copied' ? 'Copied to clipboard.' : '';

  return (
    <div>
      <button type="button" onClick={copy} disabled={state === 'copying' || !text.trim()}
        className={className}>
        {state === 'copied' ? <Check className="h-3.5 w-3.5 text-emerald-400" />
          : <Copy className="h-3.5 w-3.5" />}
        {label}
      </button>
      <span role="status" className="block text-xs text-[#c7c4d7]">{message}</span>
    </div>
  );
}
