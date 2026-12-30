export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-3 rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
      {error instanceof Error ? error.message : 'Algo deu errado'}
    </p>
  );
}
