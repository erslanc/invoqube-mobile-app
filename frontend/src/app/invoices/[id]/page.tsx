'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import StatusBadge from '@/app/components/invoices/StatusBadge';
import { Button } from "@/app/components/forms/Button";
import {Invoice} from "@/app/lib/types";
import apiService from "@/app/services/apiServices";
import {markInvoiceAsPaid} from "@/app/lib/actions";

export default function InvoiceDetailPage() {
  const params = useParams();
  const [invoice,setInvoice] = useState<Invoice | null>(null);
    useEffect(() => {
    fetchInvoice();
  }, []);
  const [loading, setLoading] = useState(false);

  const handleDownloadPdf = async () => {
      const { url } = await apiService.get(
        `/api/invoices/${invoice?.id}/pdf-link`
      );
      window.open(url, "_blank");
  }

  const fetchInvoice = async () => {
    try {
      const invoice = await apiService.get(`/api/invoices/${params.id}`);
      setInvoice(invoice);
    } catch (err) {
      console.error("Failed to fetch invoices", err);
    }
  };
  const handleMarkAsPaid = async () => {
    try {
      setLoading(true);
      if (invoice) {
        await markInvoiceAsPaid(invoice.id);
      }
      else {
        return;
      }
      await fetchInvoice();
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  if (!invoice) {
    return (
      <main className="max-w-[1200px] mx-auto px-6 pb-12">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Not Found</h1>
          <Link href="/invoices" className="text-blue-600 hover:text-blue-800">
            ← Back to Invoices
          </Link>
        </div>
      </main>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <main className="max-w-[1200px] mx-auto px-6 pb-12">
      {/* Header */}
      <div className="mb-6 md:mb-8">
        <div className="flex items-center space-x-4 mb-4 md:mb-6">
          <Link href="/invoices" className="text-blue-600 hover:text-blue-800 text-sm md:text-base">
            ← Back to Invoices
          </Link>
        </div>
        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">{invoice.invoice_number}</h1>
            <p className="text-sm md:text-base text-gray-600">Invoice Details</p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>
      </div>

    <div className="mb-6 md:mb-8 flex flex-col md:flex-row gap-3 md:gap-4">
      <Button  variant="primary"  size="sm"  onClick={handleDownloadPdf}>
        Download PDF
      </Button>
      <Button variant="outline"  size="sm" onClick={()=>{}}>
        Send to Client
      </Button>
      {invoice.status !== "paid" && (
        <Button variant="secondary"  size="sm"  onClick={handleMarkAsPaid} className="bg-green-600 text-white hover:bg-green-700 focus:ring-green-500">
          Mark as Paid
        </Button>
      )}
      {invoice.status === "draft" && (
        <Button href={`/invoices/${invoice.id}/edit`} variant="primary" size="sm" className="bg-accent hover:bg-accent-dark text-brand"
        >
          Edit Invoice
        </Button>
      )}
    </div>

      {/* Invoice Content */}
      <div className="bg-white rounded-lg shadow-lg p-4 md:p-8 mb-6 md:mb-8">
        {/* Header Section */}
        <div className="border-b border-gray-200 pb-4 md:pb-8 mb-4 md:mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-blue-600 mb-2">INVOICE</h2>
              <p className="text-sm md:text-base text-gray-600 break-all">Invoice Number: {invoice.invoice_number}</p>
            </div>
            <div className="text-right">
              <div className="w-16 h-16 md:w-24 md:h-24 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                <svg className="w-8 h-8 md:w-12 md:h-12 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-xs md:text-sm font-semibold text-gray-900">Invoqube</p>
            </div>
          </div>
        </div>

        {/* Bill To & Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-6 md:mb-8">
          <div>
            <h3 className="text-xs md:text-sm font-semibold text-gray-500 uppercase mb-2">Bill To:</h3>
            <p className="text-sm md:text-base font-semibold text-gray-900 break-words">{invoice.client_name}</p>
            <p className="text-sm md:text-base text-gray-600 break-all">{invoice.client_email}</p>
            {invoice.client_address && (
              <p className="text-sm md:text-base text-gray-600 mt-1">{invoice.client_address}</p>
            )}
          </div>
          <div className="md:text-right">
            <div className="mb-3 md:mb-4">
              <p className="text-xs md:text-sm text-gray-500">Issue Date</p>
              <p className="text-sm md:text-base font-semibold text-gray-900">{formatDate(invoice.issue_date)}</p>
            </div>
            <div>
              <p className="text-xs md:text-sm text-gray-500">Due Date</p>
              <p className="text-sm md:text-base font-semibold text-gray-900">{formatDate(invoice.due_date)}</p>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="mb-6 md:mb-8 overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left py-2 md:py-3 px-2 md:px-4 font-semibold text-gray-700 text-xs md:text-base">Description</th>
                <th className="text-right py-2 md:py-3 px-2 md:px-4 font-semibold text-gray-700 text-xs md:text-base">Qty</th>
                <th className="text-right py-2 md:py-3 px-2 md:px-4 font-semibold text-gray-700 text-xs md:text-base">Price</th>
                <th className="text-right py-2 md:py-3 px-2 md:px-4 font-semibold text-gray-700 text-xs md:text-base">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id} className="border-b border-gray-200">
                  <td className="py-3 md:py-4 px-2 md:px-4 text-gray-900 text-xs md:text-base">{item.description}</td>
                  <td className="py-3 md:py-4 px-2 md:px-4 text-right text-gray-700 text-xs md:text-base">{item.quantity}</td>
                  <td className="py-3 md:py-4 px-2 md:px-4 text-right text-gray-700 text-xs md:text-base">{formatCurrency(item.unit_price)}</td>
                  <td className="py-3 md:py-4 px-2 md:px-4 text-right font-semibold text-gray-900 text-xs md:text-base">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-6 md:mb-8">
          <div className="w-full md:w-64 space-y-2">
            <div className="flex justify-between text-gray-700 text-sm md:text-base">
              <span>Subtotal:</span>
              <span className="font-semibold">{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-700 text-sm md:text-base">
              <span>Tax (10%):</span>
              <span className="font-semibold">{formatCurrency(invoice.tax)}</span>
            </div>
            <div className="flex justify-between text-lg md:text-xl font-bold text-gray-900 pt-2 border-t-2 border-gray-300">
              <span>Total:</span>
              <span>{formatCurrency(invoice.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-6 mt-8 text-center text-sm text-gray-500">
          <p>Thank you for your business!</p>
        </div>
      </div>

      {/* Payment Timeline (for demonstration) */}
      <div className="bg-white rounded-lg shadow-lg p-4 md:p-8">
        <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-4 md:mb-6">Timeline</h2>
        <div className="space-y-4">
          <div className="flex items-start">
            <div className="w-3 h-3 bg-blue-500 rounded-full mt-1.5 mr-4"></div>
            <div>
              <p className="font-semibold text-gray-900">Invoice Created</p>
              <p className="text-sm text-gray-600">{formatDate(invoice.issue_date)}</p>
            </div>
          </div>
          {invoice.status !== 'draft' && (
            <div className="flex items-start">
              <div className="w-3 h-3 bg-blue-500 rounded-full mt-1.5 mr-4"></div>
              <div>
                <p className="font-semibold text-gray-900">Invoice Sent</p>
                <p className="text-sm text-gray-600">Sent to {invoice.client_email}</p>
              </div>
            </div>
          )}
          {invoice.status === 'paid' && (
            <div className="flex items-start">
              <div className="w-3 h-3 bg-green-500 rounded-full mt-1.5 mr-4"></div>
              <div>
                <p className="font-semibold text-gray-900">Payment Received</p>
                <p className="text-sm text-gray-600">Paid in full</p>
              </div>
            </div>
          )}
          {invoice.status === 'overdue' && (
            <div className="flex items-start">
              <div className="w-3 h-3 bg-red-500 rounded-full mt-1.5 mr-4"></div>
              <div>
                <p className="font-semibold text-gray-900">Payment Overdue</p>
                <p className="text-sm text-gray-600">Due date: {formatDate(invoice.due_date)}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
