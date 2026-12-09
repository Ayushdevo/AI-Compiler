/** Render generated JSON as text: model output must never be interpreted as HTML. */
export function JsonLines({ text }: { text: string }) {
  return text.split(/\r\n|[\r\n]/).map((line, index) => (
    <div key={index} className="flex hover:bg-[#122131]/20 font-mono py-0.5">
      <span aria-hidden="true" className="w-10 shrink-0 select-none text-right text-[#465a73] pr-4 text-xs border-r border-[#152538]">
        {index + 1}
      </span>
      <span className="min-w-0 pl-4 text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">{line}</span>
    </div>
  ));
}
