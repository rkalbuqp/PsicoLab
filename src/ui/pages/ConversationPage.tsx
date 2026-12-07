import { useEffect, useState } from 'react';
import { DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID } from '@/data/memory';
import { useRepositories } from '@/data/context';
import type { Message } from '@/domain/message';
import { useViewer } from '@/state/viewer';
import { Heading } from '../atoms';
import { ChatPanel } from '../systems/ChatPanel';

/** Conversa direta entre paciente e psicóloga. */
export function ConversationPage() {
  const { messages } = useRepositories();
  const { viewer } = useViewer();
  const [list, setList] = useState<Message[]>([]);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void messages.list(DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID).then((l) => { if (active) setList(l); });
    return () => { active = false; };
  }, [messages, version]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-3xl flex-col gap-4 md:h-[calc(100dvh-5rem)]">
      <Heading level={1}>{viewer.role === 'paciente' ? 'Conversa com a psicóloga' : 'Conversa com o paciente'}</Heading>
      <ChatPanel
        messages={list}
        me={viewer.role}
        otherName={viewer.role === 'paciente' ? 'Psicóloga' : 'Paciente'}
        onSend={async (body) => {
          await messages.send({ patientId: DEMO_PATIENT_ID, psychologistId: DEMO_PSYCHOLOGIST_ID, author: viewer.role, body });
          setVersion((v) => v + 1);
        }}
      />
    </div>
  );
}
