import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button, ErrorBox, Field } from '../components/ui';
import { api } from '../lib/api';
import type { User } from '../lib/types';

const loginSchema = z.object({
  name: z.string().optional(),
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});
const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, 'Informe seu nome'),
  password: z.string().min(8, 'Use pelo menos 8 caracteres'),
});
type Values = z.infer<typeof loginSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(isLogin ? loginSchema : registerSchema) });

  const submit = useMutation({
    mutationFn: (v: Values) => api.post<User>(isLogin ? '/auth/login' : '/auth/register', v),
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      navigate('/');
    },
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <p className="font-display text-3xl font-extrabold italic">Caderneta</p>
        <div className="stagger relative z-10 max-w-md">
          <p className="font-display text-6xl font-extrabold leading-[0.95] tracking-tight">
            Cada real<br />no seu <em className="text-warn">lugar</em>.
          </p>
          <p className="mt-6 text-lg text-paper/70">
            Importe os extratos do Nubank, Digio e PagBank, defina limites por categoria e veja para onde o dinheiro vai — mês a mês.
          </p>
        </div>
        {/* pauta de livro-caixa decorativa */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #f3ede2 0 1px, transparent 1px 34px)' }} />
        <div aria-hidden className="absolute bottom-0 left-24 top-0 w-px bg-expense/60" />
        <p className="num relative z-10 text-xs text-paper/40">R$ 0,00 → controle</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit((v) => submit.mutate(v))} className="stagger w-full max-w-sm space-y-5">
          <div>
            <p className="font-display text-2xl font-extrabold italic lg:hidden">Caderneta</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{isLogin ? 'Entrar' : 'Criar conta'}</h1>
            <p className="mt-1 text-sm text-ink-soft">{isLogin ? 'Bem-vindo de volta.' : 'Leva menos de um minuto.'}</p>
          </div>
          {!isLogin && (
            <Field label="Nome" error={formState.errors.name?.message}>
              <input className="field" autoComplete="name" {...register('name')} />
            </Field>
          )}
          <Field label="E-mail" error={formState.errors.email?.message}>
            <input className="field" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Senha" error={formState.errors.password?.message}>
            <input className="field" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} {...register('password')} />
          </Field>
          <ErrorBox error={submit.error} />
          <Button type="submit" className="w-full py-3" disabled={submit.isPending}>
            {submit.isPending ? 'Aguarde…' : isLogin ? 'Entrar' : 'Criar conta'}
          </Button>
          <p className="text-center text-sm text-ink-soft">
            {isLogin ? 'Ainda não tem conta? ' : 'Já tem conta? '}
            <Link to={isLogin ? '/cadastro' : '/login'} className="font-semibold text-ink underline underline-offset-4">
              {isLogin ? 'Cadastre-se' : 'Entrar'}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
