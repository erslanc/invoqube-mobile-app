'use client';

import React, { useEffect, useState } from 'react';
import StatsCard from '../components/invoices/StatsCard';
import {AnalyticsResponse} from "@/app/lib/types";
import apiService from "@/app/services/apiServices";

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await apiService.get('/api/analytics');
        setData(res);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);

  if (loading) {
    return <div className="p-8 text-gray-600">Loading analytics…</div>;
  }

  if (!data) {
    return <div className="p-8 text-red-600">Failed to load analytics</div>;
  }

  const {
    total_revenue,
    paid_revenue,
    overdue_revenue,
    pending_revenue,
    status_counts,
    revenue_by_month,
    top_clients,
  } = data;

  const maxMonthlyRevenue =
    revenue_by_month.length > 0
      ? Math.max(...revenue_by_month.map(r => r.revenue))
      : 1;

  return (
    <main className="max-w-[1500px] mx-auto px-6 pb-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          Analytics & Insights
        </h1>
        <p className="text-gray-600">
          Track your invoice performance and business metrics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <StatsCard
          title="Total Revenue"
          value={formatCurrency(total_revenue)}
          subtitle="All invoices"
          color="blue"
        />
        <StatsCard
          title="Paid Revenue"
          value={formatCurrency(paid_revenue)}
          subtitle={`${status_counts.paid} invoices`}
          color="green"
        />
        <StatsCard
          title="Pending Revenue"
          value={formatCurrency(pending_revenue)}
          subtitle={`${status_counts.sent + status_counts.overdue} invoices`}
          color="yellow"
        />
        <StatsCard
          title="Overdue Revenue"
          value={formatCurrency(overdue_revenue)}
          subtitle={`${status_counts.overdue} invoices`}
          color="red"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Status Distribution */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold mb-6">
            Invoice Status Distribution
          </h2>

          {[
            ['Paid', status_counts.paid, 'green'],
            ['Sent', status_counts.sent, 'blue'],
            ['Overdue', status_counts.overdue, 'red'],
            ['Draft', status_counts.draft, 'gray'],
          ].map(([label, value, color]) => (
            <div key={label} className="mb-4">
              <div className="flex justify-between mb-2">
                <span>{label}</span>
                <span className={`font-semibold text-${color}-600`}>
                  {value}
                </span>
              </div>
              <div className="w-full bg-gray-200 h-3 rounded-full">
                <div
                  className={`bg-${color}-500 h-3 rounded-full`}
                  style={{
                    width: `${
                      status_counts.total
                        ? (Number(value) / status_counts.total) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Top Clients */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold mb-6">
            Top Clients by Revenue
          </h2>

          {top_clients.length === 0 ? (
            <p className="text-gray-500">No client data available</p>
          ) : (
            <div className="space-y-4">
              {top_clients.map((client, index) => (
                <div
                  key={client.client_name}
                  className="flex justify-between items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {index + 1}
                      </span>
                    </div>
                    <span>{client.client_name}</span>
                  </div>
                  <span className="font-semibold">
                    {formatCurrency(client.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Monthly Revenue */}
      <div className="bg-white rounded-lg shadow-lg p-8">
        <h2 className="text-2xl font-semibold mb-6">
          Monthly Revenue (Paid)
        </h2>

        {revenue_by_month.length === 0 ? (
          <p className="text-gray-500">No revenue data available</p>
        ) : (
          revenue_by_month.map(({ month, revenue }) => (
            <div key={month} className="mb-4">
              <div className="flex justify-between mb-2">
                <span>{month}</span>
                <span className="font-semibold">
                  {formatCurrency(revenue)}
                </span>
              </div>
              <div className="w-full bg-gray-200 h-4 rounded-full">
                <div
                  className="bg-blue-500 h-4 rounded-full"
                  style={{
                    width: `${(revenue / maxMonthlyRevenue) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
