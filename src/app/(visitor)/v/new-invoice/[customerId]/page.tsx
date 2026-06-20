'use client';

import { use } from 'react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { NewDocumentForm } from '@/features/visitor/components/NewDocumentForm';

type PageProps = { params: Promise<{ customerId: string }> };

export default function VisitorNewInvoicePage({ params }: PageProps) {
  const { customerId } = use(params);
  return (
    <VisitorAuthGuard>
      {() => <NewDocumentForm customerId={customerId} docType="invoice" />}
    </VisitorAuthGuard>
  );
}
