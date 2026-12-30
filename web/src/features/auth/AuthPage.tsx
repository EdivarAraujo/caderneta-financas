import { AuthForm } from './components/AuthForm';
import { AuthHero } from './components/AuthHero';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <AuthHero />
      <div className="flex items-center justify-center p-6">
        <AuthForm key={mode} mode={mode} />
      </div>
    </div>
  );
}
