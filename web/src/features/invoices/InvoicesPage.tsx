import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useInvoice, useInvoiceList } from '@/hooks/useInvoices';
import { CardTabs } from './components/CardTabs';
import { InvoiceHeader } from './components/InvoiceHeader';
import { InvoiceItems } from './components/InvoiceItems';
import { InvoiceList } from './components/InvoiceList';

export function InvoicesPage() {
  const { data: accounts = [], isLoading } = useAccounts();
  const cards = accounts.filter((a) => a.type === 'CREDIT_CARD');
  const [cardId, setCardId] = useState('');
  const [month, setMonth] = useState('');

  const list = useInvoiceList(cardId);
  const detail = useInvoice(cardId, month);

  // seleciona o primeiro cartão e a fatura atual automaticamente
  useEffect(() => {
    if (!cardId && cards[0]) setCardId(cards[0].id);
  }, [cards, cardId]);
  useEffect(() => {
    if (list.data && !list.data.invoices.some((i) => i.month === month)) setMonth(list.data.currentMonth);
  }, [list.data, month]);

  if (isLoading) return <Loading />;

  if (!cards.length) {
    return (
      <>
        <PageHeader kicker="Cartões de crédito" title="Faturas" />
        <Empty title="Nenhum cartão cadastrado">
          Cadastre seu cartão (Nubank, Digio…) com dia de fechamento e vencimento em{' '}
          <Link to="/contas" className="underline">
            Contas e cartões
          </Link>
          .
        </Empty>
      </>
    );
  }

  return (
    <>
      <PageHeader kicker="Cartões de crédito" title="Faturas">
        <CardTabs
          cards={cards}
          value={cardId}
          onChange={(id) => {
            setCardId(id);
            setMonth('');
          }}
        />
      </PageHeader>

      <ErrorBox error={list.error ?? detail.error} />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {list.data ? <InvoiceList invoices={list.data.invoices} value={month} onChange={setMonth} /> : <Loading />}
        {detail.data ? (
          <div className="stagger space-y-6">
            <InvoiceHeader invoice={detail.data} />
            <InvoiceItems items={detail.data.items} />
          </div>
        ) : (
          <Loading />
        )}
      </div>
    </>
  );
}
