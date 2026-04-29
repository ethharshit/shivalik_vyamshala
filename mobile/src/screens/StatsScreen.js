import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getStreakStats } from '../services/api';
import { colors } from '../utils/colors';

export default function StatsScreen() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStreakStats(user.id).then(r => setStats(r.data.stats)).catch(() => setStats(null));
  }, []);

  if (!stats) return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.brandGreen} />
    </View>
  );

  const rankPercent = stats.total_members_in_branch > 0
    ? Math.round((1 - (stats.rank_in_branch - 1) / stats.total_members_in_branch) * 100)
    : 0;

  return (
    <ScrollView style={styles.container}>
      {/* Hero - Rank */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Your Rank in Branch</Text>
        <Text style={styles.heroValue}>#{stats.rank_in_branch}</Text>
        <Text style={styles.heroSub}>out of {stats.total_members_in_branch} members</Text>
        <View style={styles.percentile}>
          <Text style={styles.percentileText}>Top {100 - rankPercent}%</Text>
        </View>
      </View>

      {/* Streak block */}
      <View style={styles.row2}>
        <View style={styles.statBox}>
          <Text style={styles.statEmoji}>🔥</Text>
          <Text style={styles.statValue}>{stats.current_streak}</Text>
          <Text style={styles.statLabel}>Current Streak</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statEmoji}>🏆</Text>
          <Text style={styles.statValue}>{stats.longest_streak}</Text>
          <Text style={styles.statLabel}>Best Streak</Text>
        </View>
      </View>

      {/* Check-ins */}
      <View style={styles.row2}>
        <View style={styles.statBox}>
          <Text style={styles.statEmoji}>📅</Text>
          <Text style={styles.statValue}>{stats.this_week_checkins}</Text>
          <Text style={styles.statLabel}>This Week</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statEmoji}>📊</Text>
          <Text style={styles.statValue}>{stats.this_month_checkins}</Text>
          <Text style={styles.statLabel}>This Month</Text>
        </View>
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.bigCardLabel}>📈 Total Check-ins</Text>
        <Text style={styles.bigCardValue}>{stats.total_checkins}</Text>
        <Text style={styles.bigCardSub}>visits since you joined</Text>
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.bigCardLabel}>🎯 Consistency Rate</Text>
        <Text style={styles.bigCardValue}>{stats.consistency_rate}%</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${Math.min(stats.consistency_rate, 100)}%` }]} />
        </View>
        <Text style={styles.bigCardSub}>
          {stats.consistency_rate >= 70 ? '🔥 Excellent!'
           : stats.consistency_rate >= 50 ? '💪 Good — keep going!'
           : stats.consistency_rate >= 30 ? '👍 Building habits'
           : '🌱 Just started'}
        </Text>
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.bigCardLabel}>❄️ Freeze Passes</Text>
        <Text style={styles.bigCardValue}>{stats.freeze_passes_remaining} / 2</Text>
        <Text style={styles.bigCardSub}>available this month (resets on the 1st)</Text>
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.bigCardLabel}>📆 Member Since</Text>
        <Text style={styles.bigCardValue}>{stats.days_as_member} days</Text>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.charcoal },
  heroCard: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, padding: 24, borderRadius: 16, alignItems: 'center',
    shadowColor: colors.brandGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3, shadowRadius: 14, elevation: 5,
  },
  heroLabel: { color: colors.textMuted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  heroValue: { fontSize: 56, fontWeight: 'bold', color: colors.brandGreen, marginVertical: 4 },
  heroSub: { color: colors.textSecondary, fontSize: 13 },
  percentile: {
    backgroundColor: 'rgba(34, 168, 69, 0.2)',
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 16, marginTop: 12,
  },
  percentileText: { color: '#7ED99A', fontSize: 13, fontWeight: '600' },

  row2: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 8 },
  statBox: {
    flex: 1, backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 4, padding: 16, borderRadius: 12, alignItems: 'center',
  },
  statEmoji: { fontSize: 24 },
  statValue: { fontSize: 28, fontWeight: 'bold', color: colors.textPrimary, marginVertical: 4 },
  statLabel: { fontSize: 11, color: colors.textMuted },

  bigCard: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    marginHorizontal: 16, marginBottom: 8, padding: 16, borderRadius: 12,
  },
  bigCardLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  bigCardValue: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary },
  bigCardSub: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },

  progressBar: {
    height: 6, backgroundColor: colors.charcoal4,
    borderRadius: 3, marginTop: 8, overflow: 'hidden',
  },
  progressFill: {
    height: '100%', backgroundColor: colors.brandGreen,
  },
});
