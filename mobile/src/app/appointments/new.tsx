import { router, useLocalSearchParams } from 'expo-router';

import { AppointmentForm } from '@/components/AppointmentForm';
import { api } from '@/lib/api';
import { fromISODate } from '@/lib/format';

const DEFAULT_HOUR = 9;

export default function NewAppointmentScreen() {
  // The schedule passes the selected day as ?date=YYYY-MM-DD.
  const { date } = useLocalSearchParams<{ date?: string }>();
  const start = date ? fromISODate(date) : new Date();
  if (date) start.setHours(DEFAULT_HOUR, 0, 0, 0);

  return (
    <AppointmentForm
      initialStart={start}
      submitLabel="Add appointment"
      onSubmit={async (values) => {
        await api('/api/appointments/', { method: 'POST', body: JSON.stringify(values) });
        router.back();
      }}
    />
  );
}
