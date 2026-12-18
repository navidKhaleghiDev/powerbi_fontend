import { json } from '@codemirror/lang-json';
import { yaml } from '@codemirror/lang-yaml';
import {
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
} from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'use-intl';

import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';

import type { PreviewFormat } from '@/features/dashboards/api/semantic-preview';

interface SemanticCodeViewProps {
  value: string;
  format: PreviewFormat;
  emptyMessage?: string;
  showEmptyIllustration?: boolean;
}

const editorClassName = `
  max-h-136 overflow-auto text-[0.78rem]

  [&_.cm-editor]:min-h-32
  [&_.cm-scroller]:[font-family:ui-monospace,SFMono-Regular,Consolas,monospace]

  [&_.cm-foldGutter]:w-[1.4rem]
  [&_.cm-foldGutter_.cm-gutterElement]:grid
  [&_.cm-foldGutter_.cm-gutterElement]:cursor-pointer
  [&_.cm-foldGutter_.cm-gutterElement]:place-items-center
  [&_.cm-foldGutter_.cm-gutterElement]:text-base
  [&_.cm-foldGutter_.cm-gutterElement]:text-[#5272a1]
  [&_.cm-foldGutter_.cm-gutterElement:hover]:bg-[#e8f0fc]
  [&_.cm-foldGutter_.cm-gutterElement:hover]:text-[#174a9d]

  [.nb-semantic_&]:h-full
  [.nb-semantic_&]:max-h-none
  [.nb-semantic_&]:min-h-0
  [.nb-semantic_&]:w-full
  [.nb-semantic_&]:min-w-0
  [.nb-semantic_&]:flex-1
  [.nb-semantic_&]:overflow-hidden

  [.nb-semantic_&_.cm-editor]:size-full
  [.nb-semantic_&_.cm-editor]:min-h-0

  [.nb-semantic_&_.cm-scroller]:h-full
  [.nb-semantic_&_.cm-scroller]:overflow-auto

  [.nb-semantic_&_.cm-gutters]:min-h-full
  [.nb-semantic_&_.cm-gutters]:border-r
  [.nb-semantic_&_.cm-gutters]:border-[#dce4ef]
  [.nb-semantic_&_.cm-gutters]:bg-[#f2f6fc]
  [.nb-semantic_&_.cm-gutters]:text-[#72839a]

  [.nb-semantic_&_.cm-content]:px-[0.4rem]
  [.nb-semantic_&_.cm-content]:py-3
`;

export function SemanticCodeView({
  value,
  format,
  emptyMessage,
  showEmptyIllustration = false,
}: SemanticCodeViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!host.current) return;

    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          format === 'yaml' ? yaml() : json(),
          syntaxHighlighting(defaultHighlightStyle),
          foldGutter({
            openText: '⌄',
            closedText: '›',
          }),
          keymap.of(foldKeymap),
          EditorState.readOnly.of(true),
          EditorView.editable.of(false),
          EditorView.lineWrapping,
        ],
      }),
    });

    return () => view.destroy();
  }, [value, format]);

  const fa = useLocale() === 'fa';

  const copyLabel = copied ? (fa ? 'کپی شد' : 'Copied') : fa ? 'کپی' : 'Copy';

  return (
    <div className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col bg-white">
      <div className="flex min-h-[2.4rem] flex-none items-center justify-between border-b border-[#dce4ef] px-[0.8rem] py-[0.35rem] text-[0.72rem] font-bold tracking-[0.04em] text-[#5b6d84]">
        <span>{format.toUpperCase()}</span>

        <button
          type="button"
          className="flex cursor-pointer items-center gap-[0.35rem] rounded-[0.4rem] border border-[#c5d5ec] bg-[#f7faff] px-[0.55rem] py-[0.3rem] text-xs text-[#245cba] disabled:cursor-not-allowed disabled:opacity-45 [body.workspace-canvas_.nb-workbook_.nb-semantic_&]:bg-[#f7faff]! [body.workspace-canvas_.nb-workbook_.nb-semantic_&]:text-[#245cba]!"
          disabled={!value}
          aria-label={copyLabel}
          title={copyLabel}
          onClick={() => {
            void navigator.clipboard
              .writeText(value)
              .then(() => setCopied(true))
              .catch(() => undefined);
          }}
        >
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        </button>
      </div>

      <div ref={host} className={editorClassName} dir="ltr" />

      {!value && emptyMessage && (
        <div
          className="pointer-events-none absolute inset-x-8 top-[2.4rem] bottom-0 m-0 flex flex-col items-center justify-center gap-3 text-center text-[0.85rem] text-[#64758e] [&_.app-empty-illustration]:w-[min(100%,260px)]"
          role="status"
        >
          {showEmptyIllustration && <EmptyStateIllustration />}

          <p className="m-0">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}
