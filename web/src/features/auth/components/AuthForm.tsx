import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button, ErrorBox, Field, Input } from '@/components/ui';
import { useAuthSubmit, type Credentials } from '@/hooks/useAuth';

const loginSchema = z.object({
  name: z.string().optional(),
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});
const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, 'Informe seu nome'),
  password: z.string().min(8, 'Use pelo menos 8 caracteres'),
});

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const submit = useAuthSubmit(mode);
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(isLogin ? loginSchema : registerSchema),
  });
  const { errors } = formState;

  return (
    <form onSubmit={handleSubmit((v) => submit.mutate(v))} className="stagger w-full max-w-sm space-y-5">
      <div>
        <p className="font-display text-2xl font-extrabold italic lg:hidden">Caderneta</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{isLogin ? 'Entrar' : 'Criar conta'}</h1>
        <p className="mt-1 text-sm text-ink-soft">{isLogin ? 'Bem-vindo de volta.' : 'Leva menos de um minuto.'}</p>
      </div>

      {!isLogin && (
        <Field label="Nome" error={errors.name?.message}>
          <Input autoComplete="name" {...register('name')} />
        </Field>
      )}
      <Field label="E-mail" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register('email')} />
      </Field>
      <Field label="Senha" error={errors.password?.message}>
        <Input type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} {...register('password')} />
      </Field>

      <ErrorBox error={submit.error} />
      <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? 'Aguarde…' : isLogin ? 'Entrar' : 'Criar conta'}
      </Button>

      <p className="text-center text-sm text-ink-soft">
        {isLogin ? 'Ainda não tem conta? ' : 'Já tem conta? '}
        <Link to={isLogin ? '/cadastro' : '/login'} className="font-semibold text-ink underline underline-offset-4">
          {isLogin ? 'Cadastre-se' : 'Entrar'}
        </Link>
      </p>
    </form>
  );
}
