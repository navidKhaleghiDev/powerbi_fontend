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

export function SemanticCodeView({
  value,
  format,
  emptyMessage,
  showEmptyIllustration = false,
}: SemanticCodeViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const fa = useLocale() === 'fa';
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
  return (
    <div className="nb-semantic-code-view">
      <div className="nb-semantic-code-toolbar">
        <span>{format.toUpperCase()}</span>
        <button
          type="button"
          disabled={!value}
          aria-label={copied ? (fa ? 'کپی شد' : 'Copied') : fa ? 'کپی' : 'Copy'}
          title={copied ? (fa ? 'کپی شد' : 'Copied') : fa ? 'کپی' : 'Copy'}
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
      <div ref={host} className="nb-semantic-code" dir="ltr" />
      {!value && emptyMessage && (
        <div className="nb-semantic-code-placeholder" role="status">
          {showEmptyIllustration && <EmptyStateIllustration />}
          <p>{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}
