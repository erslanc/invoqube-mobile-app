'use client';

import React, { Suspense } from 'react';
import InvoicesContent from "@/app/components/InvoicesContent";

export default function InvoicesPage() {
  return (
    <Suspense fallback={<div>Loading invoices...</div>}>
      <InvoicesContent />
    </Suspense>
  );
}