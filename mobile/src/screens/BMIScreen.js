import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getBMIHistory } from '../services/api';
import { colors } from '../utils/colors';

export default function BMIScreen() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    getBMIHistory(user.id).then(r => setData(r.data));
  }, []);

  if (!data) return <View style={styles.center}><Text style={{color: colors.textPrimary}}>Loading...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Starting → Current</Text>
        <View style={styles.row}>
          <View style={styles.col}>
            <Text style={styles.bigNum}>{data.progress.starting_bmi}</Text>
            <Text style={styles.subText}>Starting BMI</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
          <View style={styles.col}>
            <Text style={styles.bigNum}>{data.progress.current_bmi}</Text>
            <Text style={styles.subText}>Current BMI</Text>
          </View>
        </View>
        <Text style={styles.changeText}>
          Change: {data.progress.bmi_change > 0 ? '+' : ''}{data.progress.bmi_change} BMI
          {' · '}
          {data.progress.weight_change > 0 ? '+' : ''}{data.progress.weight_change} kg
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>History ({data.history.length} entries)</Text>
        {data.history.map((h, i) => (
          <View key={i} style={styles.historyItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.historyDate}>{new Date(h.recorded_at).toLocaleDateString('en-IN')}</Text>
              <Text style={styles.histCategory}>{h.category}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.histVal}>{h.weight} kg</Text>
              <Text style={styles.histBmi}>BMI {h.bmi}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.charcoal },
  card: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, padding: 16, borderRadius: 12
  },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  col: { alignItems: 'center' },
  bigNum: { fontSize: 36, fontWeight: 'bold', color: colors.brandGreen },
  subText: { fontSize: 11, color: colors.textMuted },
  arrow: { fontSize: 24, color: colors.gray500 },
  changeText: { textAlign: 'center', marginTop: 12, fontSize: 14, color: colors.textSecondary },
  historyItem: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.charcoal4
  },
  historyDate: { fontWeight: '600', color: colors.textPrimary },
  histCategory: { fontSize: 12, color: colors.textMuted },
  histVal: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  histBmi: { fontSize: 12, color: colors.textMuted },
});
