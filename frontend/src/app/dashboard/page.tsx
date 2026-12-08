'use client';

import Link from 'next/link';
import StatsCard from '../components/invoices/StatsCard';
import InvoiceCard from '../components/invoices/InvoiceCard';
import {useEffect, useState} from "react";
import {Invoice, InvoiceStats} from "@/app/lib/types";
import apiService from "@/app/services/apiServices";

export default function DashboardPage() {
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<InvoiceStats>();

  useEffect(() => {
    fetchRecentInvoices();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };


  const fetchRecentInvoices = async () => {
    try {
      const invoices = await apiService.get("/api/invoices");
      const recent = invoices.slice(0, 4);
      setRecentInvoices(recent);

      const calculatedStats: InvoiceStats = {
        total: recent.length,
        pending: recent.filter(inv => inv.status === 'sent').length,
        paid: recent.filter(inv => inv.status === 'paid').length,
        overdue: recent.filter(inv => inv.status === 'overdue').length,
        totalRevenue: recent.reduce((sum, inv) => sum + inv.total_amount, 0),
        pendingRevenue: recent
          .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
          .reduce((sum, inv) => sum + inv.total_amount, 0),
      };

      setStats(calculatedStats);
    } catch (err) {
      console.error("Failed to fetch invoices", err);
    }
  };
  return (
    <main className="max-w-[1500px] mx-auto px-6 pb-12">
      {/* Hero Section - Hidden on mobile */}
      <div className="mb-12 hidden md:block">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Invoice Dashboard</h1>
        <p className="text-lg text-gray-600">
          Manage your invoices, track payments, and analyze your business performance
        </p>
      </div>

      {/* Quick Actions - Hidden on mobile (shown in bottom navbar instead) */}
      <div className="mb-12 hidden md:block">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link href="/invoices/new">
            <div className="p-6 border-2 border-dashed border-blue-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Create Invoice</h3>
                  <p className="text-sm text-gray-600">Generate a new invoice</p>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/invoices">
            <div className="p-6 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-500 hover:bg-gray-50 transition-all cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gray-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">View All Invoices</h3>
                  <p className="text-sm text-gray-600">Manage all invoices</p>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/analytics">
            <div className="p-6 border-2 border-dashed border-green-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-all cursor-pointer">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Analytics</h3>
                  <p className="text-sm text-gray-600">View insights & reports</p>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Stats Cards - Second on mobile */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12">
        <div className="hidden md:block">
          <StatsCard
            title="Total Invoices"
            value={stats?.total}
            subtitle="All time"
            color="blue"
          />
        </div>
        <div className="hidden md:block">
          <StatsCard
            title="Paid"
            value={stats?.paid}
            subtitle={formatCurrency(recentInvoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.total_amount, 0))}
            color="green"
          />
        </div>
        <StatsCard
          title="Pending"
          value={stats?.pending}
          subtitle={formatCurrency(recentInvoices.filter(inv => inv.status === 'sent').reduce((sum, inv) => sum + inv.total_amount, 0))}
          color="yellow"
          href="/invoices?status=sent"
        />
        <StatsCard
          title="Overdue"
          value={stats?.overdue}
          subtitle={formatCurrency(recentInvoices.filter(inv => inv.status === 'overdue').reduce((sum, inv) => sum + inv.total_amount, 0))}
          color="red"
          href="/invoices?status=overdue"
        />
      </div>

      {/* Recent Invoices */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-900">Recent Invoices</h2>
          <Link href="/invoices" className="text-blue-600 hover:text-blue-800 font-medium">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {recentInvoices.map((invoice, index) => (
            <InvoiceCard key={invoice.id} invoice={invoice} className={index === 3 ? 'hidden lg:block' : ''} />
          ))}
        </div>
      </div>
    </main>
  );
}
