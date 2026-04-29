import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { leaderboard } from '../services/api';
import { colors } from '../utils/colors';

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);

  useEffect(() => {
    leaderboard(user.branch_id).then(r => setRows(r.data.leaderboard));
  }, []);

  const myIndex = rows.findIndex(r => r.customer_id === user.id);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Branch Leaderboard</Text>
        <Text style={styles.heroSub}>Top streaks at {user.branch_code || 'your branch'}</Text>
      </View>

      {rows.map((r, i) => {
        const isMe = r.customer_id === user.id;
        const medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : null;
        return (
          <View key={r.customer_id} style={[styles.row, isMe && styles.rowMe]}>
            <View style={styles.rankBox}>
              {medal ? (
                <Text style={styles.medalText}>{medal}</Text>
              ) : (
                <Text style={styles.rankText}>#{r.rank}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, isMe && styles.nameMe]}>
                {r.name} {isMe && '(You)'}
              </Text>
              <Text style={styles.subText}>{r.member_code}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.streak}>🔥 {r.current_streak}</Text>
              <Text style={styles.subText}>Best: {r.longest_streak}</Text>
            </View>
          </View>
        );
      })}

      {rows.length === 0 && (
        <Text style={styles.empty}>No active members yet</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  heroCard: {
    margin: 16, padding: 20,
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.brandGreen,
    borderRadius: 12, alignItems: 'center'
  },
  heroLabel: { fontSize: 18, color: colors.textPrimary, fontWeight: 'bold' },
  heroSub: { fontSize: 13, color: colors.textMuted, marginTop: 4 },

  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    marginHorizontal: 16, marginVertical: 4, padding: 14,
    borderRadius: 8
  },
  rowMe: {
    backgroundColor: colors.brandGreenLight,
    borderColor: colors.brandGreen,
  },
  rankBox: {
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center',
    marginRight: 12
  },
  rankText: { fontSize: 16, fontWeight: 'bold', color: colors.textMuted },
  medalText: { fontSize: 28 },
  name: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  nameMe: { color: '#7ED99A' },
  subText: { fontSize: 11, color: colors.textMuted },
  streak: { fontSize: 18, fontWeight: 'bold', color: colors.brandGreen },
  empty: { textAlign: 'center', padding: 48, color: colors.textMuted },
});
