import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getMember, getStreak } from '../services/api';
import { colors } from '../utils/colors';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [member, setMember] = useState(null);
  const [streak, setStreak] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [m, s] = await Promise.all([
        getMember(user.id),
        getStreak(user.id).catch(() => ({ data: { streak: null } })),
      ]);
      setMember(m.data.member);
      setStreak(s.data.streak);
    } catch (e) { console.warn(e); }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout }
    ]);
  };

  if (!member) return <View style={styles.center}><Text style={{color: colors.textPrimary}}>Loading...</Text></View>;

  const initials = member.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const daysAsMember = member.admission_date
    ? Math.floor((new Date() - new Date(member.admission_date)) / (86400000))
    : 0;

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>

      {/* Avatar Header */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{member.name}</Text>
        <Text style={styles.code}>{member.member_code}</Text>
        <Text style={styles.branch}>📍 {member.branch_name}</Text>
      </View>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{streak?.current_streak || 0}</Text>
          <Text style={styles.statLabel}>🔥 Streak</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{streak?.longest_streak || 0}</Text>
          <Text style={styles.statLabel}>🏆 Best</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{daysAsMember}</Text>
          <Text style={styles.statLabel}>📅 Member days</Text>
        </View>
      </View>

      {/* Personal Info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Information</Text>
        <Row label="Phone" value={member.phone} />
        <Row label="Age" value={member.age || '—'} />
        <Row label="Gender" value={member.gender || '—'} />
        <Row label="Emergency Contact" value={member.emergency_contact || '—'} />
        <Row label="Address" value={member.address || '—'} />
      </View>

      {/* Body Metrics */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Body Metrics</Text>
        <Row label="Height" value={`${member.height_cm} cm`} />
        <Row label="Initial Weight" value={`${member.initial_weight} kg`} />
        <Row label="Initial BMI" value={member.initial_bmi} />
        <Row label="Joined" value={new Date(member.admission_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })} />
      </View>

      {/* Membership */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Membership</Text>
        <Row label="Status" value={member.membership_status.toUpperCase()}
          valueColor={member.membership_status === 'active' ? '#7ED99A' : '#FF8B7A'} />
        <Row label="Expiry" value={member.expiry_date ? new Date(member.expiry_date).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—'} />
        <Row label="Trainer" value={member.trainer_name || 'Not assigned'} />
      </View>

      {/* Quick Actions */}
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Feedback')}>
        <Text style={styles.menuText}>💬 Submit Feedback / Complaint</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Offers')}>
        <Text style={styles.menuText}>🎉 View Active Offers</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Leaderboard')}>
        <Text style={styles.menuText}>🏆 Branch Leaderboard</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.menuButton, styles.logoutBtn]} onPress={handleLogout}>
        <Text style={[styles.menuText, { color: '#FF6B6B' }]}>🚪 Logout</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const Row = ({ label, value, valueColor }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, valueColor && { color: valueColor }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.charcoal },
  avatarSection: {
    alignItems: 'center', padding: 24,
    backgroundColor: '#000000',
    borderBottomWidth: 1, borderBottomColor: colors.charcoal4
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.brandGreen,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12,
    shadowColor: colors.brandGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarText: { color: 'white', fontSize: 30, fontWeight: 'bold' },
  name: { color: colors.textPrimary, fontSize: 22, fontWeight: 'bold' },
  code: { color: colors.brandGreen, fontSize: 13, marginTop: 4 },
  branch: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  statsRow: { flexDirection: 'row', padding: 16, gap: 8 },
  statBox: {
    flex: 1, backgroundColor: colors.charcoal2,
    padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: colors.charcoal4,
    alignItems: 'center'
  },
  statValue: { fontSize: 26, fontWeight: 'bold', color: colors.brandGreen },
  statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  card: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, marginTop: 8, padding: 16, borderRadius: 12
  },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.charcoal4
  },
  rowLabel: { fontSize: 13, color: colors.textMuted },
  rowValue: { fontSize: 13, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right', marginLeft: 12 },
  menuButton: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    marginHorizontal: 16, marginVertical: 4,
    padding: 16, borderRadius: 8
  },
  menuText: { fontSize: 15, color: colors.textPrimary },
  logoutBtn: { borderColor: '#5a2222' },
});
