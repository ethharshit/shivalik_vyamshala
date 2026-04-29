import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getCalendar } from '../services/api';
import { colors } from '../utils/colors';

export default function CalendarScreen() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { load(); }, [month]);

  const load = async () => {
    try {
      const r = await getCalendar(user.id, month);
      setData(r.data);
    } catch (e) { console.warn(e); }
  };

  const changeMonth = (delta) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(d.toISOString().slice(0, 7));
  };

  if (!data) return <View style={styles.center}><Text style={{ color: colors.textPrimary }}>Loading...</Text></View>;

  const monthName = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Build calendar grid with leading empty cells for first weekday
  const firstWeekday = data.days[0]?.weekday || 0;
  const grid = [...Array(firstWeekday).fill(null), ...data.days];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.navBtn}>
          <Text style={styles.navBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthName}</Text>
        <TouchableOpacity onPress={() => changeMonth(1)} style={styles.navBtn}>
          <Text style={styles.navBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data.stats.total_checkins}</Text>
          <Text style={styles.statLabel}>Check-ins</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data.stats.attendance_rate}%</Text>
          <Text style={styles.statLabel}>Attendance</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data.stats.days_in_month}</Text>
          <Text style={styles.statLabel}>Days</Text>
        </View>
      </View>

      <View style={styles.calendar}>
        <View style={styles.weekdayRow}>
          {weekdays.map((w, i) => <Text key={i} style={styles.weekdayCell}>{w}</Text>)}
        </View>
        <View style={styles.daysGrid}>
          {grid.map((d, i) => (
            <View key={i} style={styles.dayCell}>
              {d && (
                <View style={[
                  styles.dayBox,
                  d.checked_in && styles.dayCheckedIn,
                  d.is_today && styles.dayToday,
                  d.is_future && styles.dayFuture,
                ]}>
                  <Text style={[
                    styles.dayNum,
                    d.checked_in && styles.dayNumChecked,
                    d.is_future && styles.dayNumFuture
                  ]}>
                    {d.day}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, styles.dayCheckedIn]} />
          <Text style={styles.legendText}>Checked in</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, styles.dayToday]} />
          <Text style={styles.legendText}>Today</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { backgroundColor: colors.charcoal3 }]} />
          <Text style={styles.legendText}>Missed</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.charcoal },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16
  },
  monthLabel: { fontSize: 18, fontWeight: '600', color: colors.textPrimary },
  navBtn: {
    width: 36, height: 36, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.charcoal2, borderRadius: 8,
    borderWidth: 1, borderColor: colors.charcoal4
  },
  navBtnText: { color: colors.brandGreen, fontSize: 22, fontWeight: 'bold' },

  statsRow: { flexDirection: 'row', paddingHorizontal: 12, marginBottom: 16 },
  statCard: {
    flex: 1, marginHorizontal: 4, padding: 12,
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    borderRadius: 8, alignItems: 'center'
  },
  statValue: { fontSize: 22, fontWeight: 'bold', color: colors.brandGreen },
  statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  calendar: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, padding: 12, borderRadius: 12
  },
  weekdayRow: { flexDirection: 'row', marginBottom: 8 },
  weekdayCell: {
    flex: 1, textAlign: 'center', fontSize: 11,
    color: colors.textMuted, fontWeight: '600'
  },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
  dayBox: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.charcoal3, borderRadius: 6
  },
  dayCheckedIn: {
    backgroundColor: colors.brandGreen,
    shadowColor: colors.brandGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, shadowRadius: 4, elevation: 4
  },
  dayToday: {
    borderWidth: 2, borderColor: colors.saffron,
  },
  dayFuture: { backgroundColor: 'transparent', opacity: 0.3 },
  dayNum: { fontSize: 13, color: colors.textPrimary, fontWeight: '500' },
  dayNumChecked: { color: 'white', fontWeight: 'bold' },
  dayNumFuture: { color: colors.gray500 },

  legend: {
    flexDirection: 'row', justifyContent: 'center', gap: 16,
    padding: 16
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 16, height: 16, borderRadius: 4 },
  legendText: { fontSize: 12, color: colors.textMuted },
});
