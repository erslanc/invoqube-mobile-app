import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { AppointmentForm } from '@/components/AppointmentForm';
import { ErrorText, Loading, Screen } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import type { Appointment } from '@/lib/types';

export default function EditAppointmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Appointment>(`/api/appointments/${id}`).then(setAppointment, (e) => setError(errorText(e)));
  }, [id]);

  if (!appointment) return <Screen>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</Screen>;

  const remove = () =>
    Alert.alert('Delete appointment?', `The appointment with ${appointment.client_name} will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/api/appointments/${appointment.id}`, { method: 'DELETE' });
            router.back();
          } catch (e) {
            Alert.alert('Could not delete appointment', errorText(e));
          }
        },
      },
    ]);

  return (
    <AppointmentForm
      appointment={appointment}
      submitLabel="Save changes"
      onDelete={remove}
      onSubmit={async (values) => {
        await api(`/api/appointments/${appointment.id}`, { method: 'PUT', body: JSON.stringify(values) });
        router.back();
      }}
    />
  );
}
