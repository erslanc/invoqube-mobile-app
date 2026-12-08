import { useState } from 'react';
import { Alert } from 'react-native';

import { errorText } from '@/lib/api';
import type { Appointment, AppointmentInput } from '@/lib/types';

import { DateTimeField } from './DateTimeField';
import { Button, Card, Field, Screen } from './ui';

// Create and edit form for an appointment. `initialStart` sets the time of a new one.
export function AppointmentForm({
  appointment,
  initialStart,
  submitLabel,
  onSubmit,
  onDelete,
}: {
  appointment?: Appointment;
  initialStart?: Date;
  submitLabel: string;
  onSubmit: (values: AppointmentInput) => Promise<void>;
  onDelete?: () => void;
}) {
  const [clientName, setClientName] = useState(appointment?.client_name ?? '');
  const [clientAddress, setClientAddress] = useState(appointment?.client_address ?? '');
  const [description, setDescription] = useState(appointment?.description ?? '');
  const [startsAt, setStartsAt] = useState(
    () => (appointment ? new Date(appointment.starts_at) : initialStart ?? new Date()),
  );
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!clientName.trim()) {
      Alert.alert('Check the appointment', 'Enter the client name.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        client_name: clientName.trim(),
        client_address: clientAddress.trim(),
        description: description.trim(),
        // toISOString() is UTC with a Z suffix, which the API requires (an offset).
        starts_at: startsAt.toISOString(),
      });
    } catch (e) {
      Alert.alert('Could not save appointment', errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card title="Client">
        <Field label="Client name" value={clientName} onChangeText={setClientName} placeholder="Enter client name" />
        <Field label="Address" value={clientAddress} onChangeText={setClientAddress} multiline />
      </Card>
      <Card title="Appointment">
        <DateTimeField label="Starts" value={startsAt} onChange={setStartsAt} />
        <Field
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="What is the meeting about?"
          multiline
        />
      </Card>
      <Button title={submitLabel} onPress={submit} busy={busy} />
      {onDelete && <Button title="Delete appointment" variant="danger" onPress={onDelete} disabled={busy} />}
    </Screen>
  );
}
