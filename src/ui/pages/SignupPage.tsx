import { useState } from 'react';
import { useRepositories } from '@/data/context';
import type { SignupError } from '@/data/repositories';
import type { User } from '@/domain/user';
import { Heading, Surface } from '../atoms';
import { SignupForm } from '../systems/SignupForm';

const signupErrorText = (e: SignupError): string => {
  switch (e.kind) {
    case 'email_em_uso': return 'Este e-mail já tem cadastro.';
    case 'crp_em_uso': return 'Este CRP já está vinculado a outra conta. Fale com o suporte se for o seu.';
    case 'falha_de_rede': return 'Não foi possível concluir agora. Tente de novo em instantes.';
  }
};

export function SignupPage() {
  const { auth } = useRepositories();
  const [created, setCreated] = useState<User | null>(null);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Heading level={1}>Criar conta</Heading>
      {created === null ? (
        <Surface>
          <SignupForm onSubmit={async (input) => {
            const result = await auth.signUp(input);
            if (!result.ok) return signupErrorText(result.error);
            setCreated(result.value);
            return null;
          }} />
        </Surface>
      ) : (
        <Surface className="flex flex-col gap-2 bg-salvia-100">
          <Heading level={2}>Conta criada, {created.displayName}.</Heading>
          {created.role === 'psicologo'
            ? <p>CRP {created.crp.formatted} ({created.uf}) registrado. Situação da verificação: {created.crpStatus}.</p>
            : <p>Agora você pode registrar episódios e conversar com sua psicóloga quando ela enviar o convite.</p>}
        </Surface>
      )}
    </div>
  );
}
