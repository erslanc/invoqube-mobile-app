'use client';

import React, { useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay } from 'date-fns';

interface Reservation {
  id: string;
  clientName: string;
  clientAddress: string;
  description: string;
  scheduledTime: string;
  date: Date;
}

const mockReservations: Reservation[] = [
  {
    id: '1',
    clientName: 'Northwind Studio',
    clientAddress: '123 Main St, New York, NY',
    description: 'Website redesign consultation',
    scheduledTime: '10:00 AM',
    date: new Date(2026, 0, 8),
  },
  {
    id: '2',
    clientName: 'Bluefield Design',
    clientAddress: '456 Oak Ave, Brooklyn, NY',
    description: 'Logo design review',
    scheduledTime: '2:00 PM',
    date: new Date(2026, 0, 8),
  },
  {
    id: '3',
    clientName: 'Crestline Apps',
    clientAddress: '789 Pine Rd, Queens, NY',
    description: 'Mobile app development meeting',
    scheduledTime: '11:30 AM',
    date: new Date(2026, 0, 12),
  },
  {
    id: '4',
    clientName: 'Summit Marketing',
    clientAddress: '321 Elm St, Manhattan, NY',
    description: 'SEO optimization consultation',
    scheduledTime: '3:30 PM',
    date: new Date(2026, 0, 15),
  },
];

export default function SchedulePage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [showModal, setShowModal] = useState(false);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get day of week for first day to properly offset calendar
  const firstDayOfWeek = monthStart.getDay();

  const getReservationsForDay = (day: Date) => {
    return mockReservations.filter(reservation => 
      isSameDay(reservation.date, day)
    );
  };

  const handleReservationClick = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setShowModal(true);
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  return (
    <main className="max-w-[1500px] mx-auto px-4 md:px-6 pb-12">
      {/* Header */}
      <div className="mb-6 md:mb-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-2">Schedule</h1>
            <p className="text-sm md:text-base text-gray-600">Manage your client appointments and reservations</p>
          </div>
          <button className="w-full md:w-auto px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center space-x-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>New Appointment</span>
          </button>
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-white rounded-lg shadow-lg p-4 md:p-6">
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={goToPreviousMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
          <button
            onClick={goToNextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Day Names */}
        <div className="hidden md:grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-semibold text-gray-600 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-3 md:grid-cols-7 gap-1 md:gap-2">
          {/* Empty cells for days before month starts - only on desktop */}
          <div className="hidden md:contents">
            {Array.from({ length: firstDayOfWeek }).map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square" />
            ))}
          </div>
          
          {/* Actual days */}
          {daysInMonth.map(day => {
            const reservations = getReservationsForDay(day);
            const isCurrentDay = isToday(day);
            const hasReservations = reservations.length > 0;
            
            return (
              <div
                key={day.toISOString()}
                className={`aspect-square border-2 rounded-md md:rounded-lg p-2 md:p-2 transition-all ${
                  isCurrentDay 
                    ? 'bg-blue-100 border-blue-500 shadow-md' 
                    : hasReservations
                    ? 'bg-green-50 border-green-300 hover:bg-green-100'
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className={`text-xs md:text-sm font-bold mb-1 md:mb-1 ${
                  isCurrentDay ? 'text-blue-700' : hasReservations ? 'text-green-700' : 'text-gray-700'
                }`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-1 md:space-y-1">
                  {reservations.map(reservation => (
                    <button
                      key={reservation.id}
                      onClick={() => handleReservationClick(reservation)}
                      className="w-full text-left px-1 py-1 bg-blue-500 hover:bg-blue-600 rounded text-[10px] md:text-xs text-white font-medium transition-colors shadow-sm"
                    >
                      <div className="truncate">{reservation.scheduledTime}</div>
                      <div className="hidden md:block truncate text-[10px] opacity-90">{reservation.clientName}</div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reservation Detail Modal */}
      {showModal && selectedReservation && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <h3 id="reservation-dialog-title" className="text-xl font-bold text-gray-900">Appointment Details</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Client Name</label>
                <p className="text-base font-semibold text-gray-900">{selectedReservation.clientName}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Address</label>
                <p className="text-base text-gray-900">{selectedReservation.clientAddress}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Description</label>
                <p className="text-base text-gray-900">{selectedReservation.description}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Scheduled Time</label>
                <p className="text-base font-semibold text-gray-900">
                  {format(selectedReservation.date, 'MMMM d, yyyy')} at {selectedReservation.scheduledTime}
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                disabled
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold opacity-50 cursor-not-allowed"
              >
                Edit
              </button>
              <button
                type="button"
                disabled
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold opacity-50 cursor-not-allowed"
              >
                Cancel Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
