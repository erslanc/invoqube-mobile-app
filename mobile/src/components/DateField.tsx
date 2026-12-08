import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate, fromISODate, toISODate } from '@/lib/format';

import { colors } from './ui';

// Date input bound to a YYYY-MM-DD string. iOS shows the inline compact picker;
// Android opens the system dialog on tap.
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  minimumDate?: string;
}) {
  const date = fromISODate(value);
  const min = minimumDate ? fromISODate(minimumDate) : undefined;
  const change = (_event: unknown, picked: Date) => onChange(toISODate(picked));

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker value={date} mode="date" display="compact" minimumDate={min} onValueChange={change} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${formatDate(value)}`}
          style={styles.button}
          onPress={() =>
            DateTimePickerAndroid.open({ value: date, mode: 'date', minimumDate: min, onValueChange: change })
          }
        >
          <Text style={styles.value}>{formatDate(value)}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  label: { fontSize: 16, color: colors.text },
  button: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  value: { fontSize: 16, color: colors.text },
});
