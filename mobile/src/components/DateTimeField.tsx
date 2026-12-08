import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from './ui';

// Date and time input. iOS shows the inline compact picker; Android has no
// combined dialog, so it opens the date dialog and then the time dialog.
export function DateTimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
}) {
  function openAndroid() {
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      onValueChange: (_event, day) =>
        DateTimePickerAndroid.open({
          value: day,
          mode: 'time',
          onValueChange: (_e, time) => onChange(time),
        }),
    });
  }

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value}
          mode="datetime"
          display="compact"
          minuteInterval={5}
          onValueChange={(_event, date) => onChange(date)}
        />
      ) : (
        <Pressable accessibilityRole="button" style={styles.button} onPress={openAndroid}>
          <Text style={styles.value}>
            {value.toLocaleDateString()} {value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, gap: 12 },
  label: { fontSize: 16, color: colors.text },
  button: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  value: { fontSize: 16, color: colors.text },
});
