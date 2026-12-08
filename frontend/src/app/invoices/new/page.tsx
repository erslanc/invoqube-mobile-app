'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { LineItem } from '@/app/lib/types';
import {Button} from "@/app/components/forms/Button";
import {Input} from "@/app/components/forms/Input";
import {Textarea} from "@/app/components/forms/TextArea";
import apiService from "@/app/services/apiServices";
import {useRouter} from "next/navigation";
import {DescriptionInput} from "@/app/components/forms/DescriptionInput";

export default function NewInvoicePage() {
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const clientNameRef = useRef<HTMLInputElement>(null);
  const clientEmailRef = useRef<HTMLInputElement>(null);
  const issueDateRef = useRef<HTMLInputElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const calculateDueDate = (date: string) => {
    const issueDateTime = new Date(date);
    issueDateTime.setDate(issueDateTime.getDate() + 7);
    return issueDateTime.toISOString().split('T')[0];
  };
  
  const [dueDate, setDueDate] = useState(calculateDueDate(new Date().toISOString().split('T')[0]));
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: '', quantity: 1, unit_price: '' as any, total: 0 }
  ]);

  const commonDescriptions = [
    'Web Development Services',
    'Graphic Design',
    'Consulting Services',
    'Software License',
    'Monthly Subscription'
  ];

  const addItem = () => {
    const newItem: LineItem = {
      id: String(items.length + 1),
      description: '',
      quantity: 1,
      unit_price: '' as any,
      total: 0
    };
    setItems([...items, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof LineItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unit_price') {
          const qty = typeof updated.quantity === 'string' ? parseFloat(updated.quantity) || 0 : updated.quantity;
          const price = typeof updated.unit_price === 'string' ? parseFloat(updated.unit_price) || 0 : updated.unit_price;
          updated.total = qty * price;
        }
        return updated;
      }
      return item;
    }));
  };

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const taxRate = 0.1;
  const tax = subtotal * taxRate;
  const total = subtotal + tax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!clientName.trim()) {
      alert('Please enter client name');
      clientNameRef.current?.focus();
      return;
    }

    if (!clientEmail.trim()) {
      alert('Please enter client email');
      clientEmailRef.current?.focus();
      return;
    }

    if (!clientAddress.trim()) {
      alert('Please enter client address');
      return;
    }

    // Validate email format with comprehensive regex
    // This pattern follows RFC 5322 standard for email validation
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!emailRegex.test(clientEmail)) {
      alert('Please enter a valid email address');
      clientEmailRef.current?.focus();
      return;
    }

    if (!issueDate) {
      alert('Please select an issue date');
      issueDateRef.current?.focus();
      return;
    }

    if (!dueDate) {
      alert('Please select a due date');
      dueDateRef.current?.focus();
      return;
    }

    // Validate at least one item with valid data
    const validItems = items.filter(item => 
      item.description.trim() && 
      item.quantity > 0 && 
      item.unit_price && 
      Number(item.unit_price) > 0
    );

    if (validItems.length === 0) {
      alert('Please add at least one invoice item with description, quantity, and price');
      return;
    }

    try {
      setLoading(true);

      const payload = {
        client_name: clientName,
        client_email: clientEmail,
        client_address: clientAddress,
        issue_date: issueDate,
        due_date: dueDate,
        items: validItems.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
        })),
      };

      await apiService.post("/api/invoices/new/", payload);
      router.push("/invoices?refresh=" + Date.now());
    } catch (err: any) {
      alert(err.message || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-[1200px] mx-auto px-4 md:px-6 pb-12">
      <div className="mb-6 md:mb-8">
        <div className="flex items-center space-x-4 mb-4 md:mb-6">
          <Link href="/invoices" className="text-blue-600 hover:text-blue-800 text-sm md:text-base">
            ← Back to Invoices
          </Link>
        </div>
        <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">Create New Invoice</h1>
        <p className="text-sm md:text-base text-gray-600">Fill in the details below to generate a new invoice</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="bg-white rounded-lg shadow-lg p-8">
        {/* Client Information */}
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-4">Client Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              <Input
                ref={clientNameRef}
                label="Client Name"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter client name"
              />
              <Input
                ref={clientEmailRef}
                label="Client Email"
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@example.com"
              />
            <div className="md:col-span-2">
              <Textarea
                label="Client Address"
                rows={3}
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Invoice Dates */}
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-4">Invoice Dates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <Input
              ref={issueDateRef}
              label="Issue Date"
              type="date"
              required
              value={issueDate}
              onChange={(e) => {
                setIssueDate(e.target.value);
                setDueDate(calculateDueDate(e.target.value));
              }}
            />
              <Input
              ref={dueDateRef}
              label="Due Date"
              type="date"
              required
              min={issueDate}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div className="mb-6 md:mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl md:text-2xl font-semibold text-gray-900">Items</h2>
            <Button  variant="primary" size="sm"  onClick={addItem}>
              + Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-3 md:p-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
                  <div className="md:col-span-5">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <DescriptionInput
                      value={item.description}
                      onChange={(value) => updateItem(item.id, 'description', value)}
                      dataItemId={item.id}
                      commonDescriptions={commonDescriptions}
                    />
                  </div>

                  <div className="col-span-4 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                    />
                  </div>

                  <div className="col-span-4 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) => updateItem(item.id, 'unit_price', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                    />
                  </div>

                  <div className="col-span-3 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Total
                    </label>
                    <div className="px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-semibold text-base">
                      {"$" + item.total.toFixed(2)}
                    </div>
                  </div>

                  <div className="col-span-1 flex items-end">
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="w-full md:w-auto px-3 py-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors touch-manipulation text-lg md:text-base"
                        aria-label="Remove item"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="mb-6 md:mb-8 bg-gray-50 p-4 md:p-6 rounded-lg">
          <div className="max-w-md ml-auto space-y-2 md:space-y-3">
            <div className="flex justify-between text-gray-700">
              <span>Subtotal:</span>
              <span className="font-semibold">{"$" + subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span>Tax 10%:</span>
              <span className="font-semibold">{"$" + tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-gray-900 pt-3 border-t border-gray-300">
              <span>Total:</span>
              <span>{"$" + total.toFixed(2)}</span>
            </div>
          </div>
        </div>

      <div className="flex flex-col md:flex-row justify-end gap-3 md:gap-4">
        <Button href="/invoices" variant="outline">
          Cancel
        </Button>

        <Button variant="outline" onClick={() => {}}>
          Save as Draft
        </Button>

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
        >
          {loading ? "Creating..." : "Create Invoice"}
        </Button>
      </div>

      </form>
    </main>
  );
}
