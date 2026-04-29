import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDiet } from '../services/api';
import { colors } from '../utils/colors';

export default function DietScreen() {
  const { user } = useAuth();
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDiet(user.id).then(r => setChart(r.data.chart)).finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={styles.center}><Text style={{color: colors.textPrimary}}>Loading...</Text></View>;
  if (!chart) return (
    <View style={styles.center}>
      <Text style={styles.empty}>No diet chart assigned yet</Text>
      <Text style={styles.subEmpty}>Ask your trainer to create one</Text>
    </View>
  );

  if (chart.is_locked) return (
    <View style={styles.center}>
      <Text style={styles.locked}>🔒 Diet Chart Locked</Text>
      <Text style={styles.subEmpty}>{chart.message}</Text>
    </View>
  );

  const meals = [
    { label: '🌅 Early Morning', value: chart.early_morning },
    { label: '🍳 Breakfast', value: chart.breakfast },
    { label: '🍎 Mid Morning', value: chart.mid_morning },
    { label: '🍛 Lunch', value: chart.lunch },
    { label: '🫖 Evening', value: chart.evening },
    { label: '🍲 Dinner', value: chart.dinner },
    { label: '🥤 Post Workout', value: chart.post_workout },
  ];

  return (
    <ScrollView style={styles.container}>
      {chart.trainer_name && (
        <Text style={styles.subtitle}>By: {chart.trainer_name}</Text>
      )}
      {meals.filter(m => m.value).map((meal, i) => (
        <View key={i} style={styles.card}>
          <Text style={styles.mealLabel}>{meal.label}</Text>
          <Text style={styles.mealText}>{meal.value}</Text>
        </View>
      ))}

      {chart.notes && (
        <View style={styles.card}>
          <Text style={styles.mealLabel}>📝 Notes</Text>
          <Text style={styles.mealText}>{chart.notes}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: colors.charcoal },
  subtitle: { color: colors.brandGreen, fontSize: 13, padding: 16, paddingBottom: 0 },
  card: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 12, marginBottom: 4, padding: 16, borderRadius: 12
  },
  mealLabel: { fontSize: 14, color: colors.brandGreen, fontWeight: '600', marginBottom: 6 },
  mealText: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  empty: { fontSize: 18, fontWeight: '600', color: colors.textPrimary },
  locked: { fontSize: 22, fontWeight: '600', color: colors.textPrimary },
  subEmpty: { fontSize: 14, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
});
