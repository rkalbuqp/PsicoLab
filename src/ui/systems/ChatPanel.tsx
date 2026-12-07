import { SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Message } from '@/domain/message';
import { formatDateTime } from '@/lib/datetime';
import { cn } from '@/lib/cn';
import { Button, TextArea } from '../atoms';

interface ChatPanelProps {
  readonly messages: readonly Message[];
  readonly me: Message['author'];
  readonly otherName: string;
  readonly onSend: (body: string) => Promise<void>;
}

/** Sistema: conversa direta. Enter envia; Shift+Enter quebra a linha. */
export function ChatPanel({ messages, me, otherName, onSend }: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [messages.length]);

  const send = async () => {
    const body = draft.trim();
    if (body.length === 0 || sending) return;
    setSending(true);
    try {
      await onSend(body);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div role="log" aria-live="polite" aria-label={`Conversa com ${otherName}`}
        className="flex min-h-64 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-surface-sunken p-4">
        {messages.length === 0 && <p className="m-auto text-center text-ink-muted">Nenhuma mensagem ainda. Escreva quando precisar.</p>}
        {messages.map((m) => {
          const mine = m.author === me;
          return (
            <div key={m.id} className={cn('flex max-w-[85%] flex-col gap-1', mine ? 'self-end items-end' : 'self-start items-start')}>
              <p className={cn('whitespace-pre-line rounded-2xl px-4 py-2.5 text-ink', mine ? 'rounded-br-md bg-lavanda-200' : 'rounded-bl-md bg-surface border border-line')}>
                {m.body}
              </p>
              <time dateTime={m.sentAt} className="text-xs text-ink-muted">{mine ? 'Você' : otherName} · {formatDateTime(m.sentAt)}</time>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <TextArea aria-label="Mensagem" rows={2} value={draft} placeholder="Escreva uma mensagem…" className="flex-1"
          onChange={(e) => { setDraft(e.currentTarget.value); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
        <Button type="submit" variant="primary" size="lg" disabled={sending || draft.trim().length === 0}
          aria-label="Enviar mensagem" icon={<SendHorizontal aria-hidden size={20} />} />
      </form>
    </div>
  );
}
