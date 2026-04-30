import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  getMember, getStreak, checkIn, quoteOfDay, listActiveOffers, unreadAlerts
} from '../services/api';
import { colors } from '../utils/colors';
import StreakPill from '../components/StreakPill';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [member, setMember] = useState(null);
  const [streak, setStreak] = useState(null);
  const [quote, setQuote] = useState(null);
  const [offers, setOffers] = useState([]);
  const [unread, setUnread] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, s, q, o, u] = await Promise.all([
        getMember(user.id),
        getStreak(user.id).catch(() => ({ data: { streak: null } })),
        quoteOfDay().catch(() => ({ data: { quote: null } })),
        listActiveOffers().catch(() => ({ data: { offers: [] } })),
        unreadAlerts().catch(() => ({ data: { unread: 0 } })),
      ]);
      setMember(m.data.member);
      setStreak(s.data.streak);
      setQuote(q.data.quote);
      setOffers(o.data.offers || []);
      setUnread(u.data.unread || 0);
    } catch (e) {
      console.warn('Load failed', e);
    }
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleCheckIn = async () => {
    try {
      const r = await checkIn(user.id);
      Alert.alert(r.data.isSundayToday ? '🛌 Rest Day' : '✅ Check-in Successful', r.data.message);
      load();
    } catch (err) {
      Alert.alert('Note', err.response?.data?.error || 'Check-in failed');
    }
  };

  if (!member) return <View style={styles.center}><Text style={{color: colors.textPrimary}}>Loading...</Text></View>;

  const daysLeft = member.expiry_date
    ? Math.ceil((new Date(member.expiry_date) - new Date()) / (1000 * 60 * 60 * 24))
    : 0;

  const isSunday = streak?.is_sunday_today || new Date().getDay() === 0;
  const checkedInToday = streak?.checked_in_today || false;

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>

      {/* Header with Streak Pill (top right) */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>नमस्ते 🙏</Text>
          <Text style={styles.name} numberOfLines={1}>{member.name}</Text>
          <Text style={styles.code}>{member.member_code}</Text>
        </View>
        <View style={styles.headerRight}>
          <StreakPill streak={streak} />
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.bellWrap}>
              <Text style={styles.bell}>🔔</Text>
              {unread > 0 && <View style={styles.bellBadge}><Text style={styles.bellBadgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
            </TouchableOpacity>
            <TouchableOpacity onPress={logout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Quote of the Day */}
      {quote && (
        <View style={styles.quoteCard}>
          <Text style={styles.quoteEmoji}>💭</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.quoteText}>"{quote.text_hindi || quote.text}"</Text>
            {quote.text_hindi && quote.text_hindi !== quote.text && (
              <Text style={styles.quoteEnglish}>{quote.text}</Text>
            )}
          </View>
        </View>
      )}

      {/* Streak Status Banner */}
      {streak && (
        <View style={styles.streakBanner}>
          {isSunday ? (
            <>
              <Text style={styles.streakBannerEmoji}>🛌</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.streakBannerTitle}>Rest Day! Sunday is Off</Text>
                <Text style={styles.streakBannerSub}>Your {streak.current_streak}-day streak is safe. See you Monday! 💪</Text>
              </View>
            </>
          ) : streak.streak_at_risk && !checkedInToday ? (
            <>
              <Text style={styles.streakBannerEmoji}>⚠️</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.streakBannerTitle, { color: '#FF6B6B' }]}>Streak at risk!</Text>
                <Text style={styles.streakBannerSub}>Check in today to keep your {streak.current_streak}-day streak burning! 🔥</Text>
              </View>
            </>
          ) : checkedInToday ? (
            <>
              <Text style={styles.streakBannerEmoji}>🔥</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.streakBannerTitle, { color: '#FF8C32' }]}>You're on fire!</Text>
                <Text style={styles.streakBannerSub}>{streak.current_streak} days strong. Best: {streak.longest_streak} days</Text>
              </View>
            </>
          ) : streak.current_streak === 0 ? (
            <>
              <Text style={styles.streakBannerEmoji}>💪</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.streakBannerTitle}>Start your streak today!</Text>
                <Text style={styles.streakBannerSub}>Check in below to begin</Text>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.streakBannerEmoji}>🎯</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.streakBannerTitle}>Check in to grow your streak</Text>
                <Text style={styles.streakBannerSub}>Currently at {streak.current_streak} days</Text>
              </View>
            </>
          )}
        </View>
      )}

      {/* Check-in Button */}
      <TouchableOpacity
        style={[styles.checkInBtn, checkedInToday && styles.checkInBtnDone, isSunday && styles.checkInBtnSunday]}
        onPress={handleCheckIn}
        disabled={checkedInToday}
      >
        <Text style={styles.checkInText}>
          {checkedInToday ? '✓ Already Checked In Today'
           : isSunday ? '🛌 Sunday Check-in (Optional)'
           : '✓ Check-In Today'}
        </Text>
      </TouchableOpacity>

      {/* Active Offers Banner */}
      {offers.length > 0 && (
        <TouchableOpacity style={styles.offersBanner} onPress={() => navigation.navigate('Offers')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.offersBannerEmoji}>🎁</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.offersBannerTitle}>{offers.length} active offer{offers.length > 1 ? 's' : ''} available</Text>
              <Text style={styles.offersBannerSub}>{offers[0].title}</Text>
            </View>
            <Text style={styles.offersBannerArrow}>›</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Membership Status */}
      <View style={styles.bigCard}>
        <Text style={styles.bigLabel}>Membership Status</Text>
        <Text style={[styles.statusBadge, member.membership_status === 'active' ? styles.activeBadge : styles.expiredBadge]}>
          {member.membership_status.toUpperCase()}
        </Text>
        {member.expiry_date && (
          <Text style={styles.expiryText}>
            {daysLeft > 0 ? `${daysLeft} days remaining (expires ${new Date(member.expiry_date).toLocaleDateString('en-IN')})`
             : daysLeft === 0 ? 'Expires today!'
             : `Expired ${Math.abs(daysLeft)} days ago — please renew`}
          </Text>
        )}
        {(daysLeft <= 7 || daysLeft < 0) && (
          <TouchableOpacity style={styles.renewLink} onPress={() => navigation.navigate('Notifications')}>
            <Text style={styles.renewLinkText}>💳 Request Renewal →</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Body Metrics */}
      <View style={styles.bigCard}>
        <Text style={styles.bigLabel}>📊 Body Metrics</Text>
        <View style={styles.row}>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>Height</Text>
            <Text style={styles.miniValue}>{member.height_cm} cm</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>Initial Weight</Text>
            <Text style={styles.miniValue}>{member.initial_weight} kg</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={styles.miniLabel}>Initial BMI</Text>
            <Text style={styles.miniValue}>{member.initial_bmi}</Text>
          </View>
        </View>
      </View>

      {/* Badges */}
      {streak?.badges?.length > 0 && (
        <View style={styles.bigCard}>
          <Text style={styles.bigLabel}>🏅 Badges Earned ({streak.badges.length})</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {streak.badges.map((b, i) => (
              <View key={i} style={styles.badgePill}>
                <Text style={styles.badgeText}>{b.icon} {b.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Menu */}
      <View style={styles.menuGrid}>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Stats')}>
          <Text style={styles.menuItemEmoji}>📊</Text>
          <Text style={styles.menuItemText}>My Stats</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Leaderboard')}>
          <Text style={styles.menuItemEmoji}>🏆</Text>
          <Text style={styles.menuItemText}>Leaderboard</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Calendar')}>
          <Text style={styles.menuItemEmoji}>📅</Text>
          <Text style={styles.menuItemText}>Calendar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Offers')}>
          <Text style={styles.menuItemEmoji}>🎁</Text>
          <Text style={styles.menuItemText}>Offers</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('BMI')}>
        <Text style={styles.menuText}>📈 BMI Progress</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Diet')}>
        <Text style={styles.menuText}>🥗 Diet Chart</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Payments')}>
        <Text style={styles.menuText}>💳 Payment History</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Messages')}>
        <Text style={styles.menuText}>💬 Trainer Messages</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Feedback')}>
        <Text style={styles.menuText}>📝 Submit Feedback / Complaint</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate('Profile')}>
        <Text style={styles.menuText}>👤 My Full Profile</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.charcoal },
  header: {
    backgroundColor: '#000000',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: colors.charcoal4,
    flexDirection: 'row', alignItems: 'flex-start',
  },
  headerRight: { alignItems: 'flex-end' },
  headerActions: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  bellWrap: { marginRight: 12, position: 'relative' },
  bell: { fontSize: 18 },
  bellBadge: {
    position: 'absolute', top: -4, right: -8,
    backgroundColor: '#FF4500', minWidth: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: { color: 'white', fontSize: 10, fontWeight: '700' },
  greeting: { color: colors.textMuted, fontSize: 13 },
  name: { color: colors.textPrimary, fontSize: 22, fontWeight: 'bold', marginTop: 2 },
  code: { color: colors.brandGreen, fontSize: 12, marginTop: 4 },
  logoutText: { color: '#ff6b6b', fontSize: 12 },

  quoteCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: colors.charcoal2,
    borderLeftWidth: 4, borderLeftColor: colors.saffron,
    margin: 16, marginBottom: 8,
    padding: 14, borderRadius: 12,
  },
  quoteEmoji: { fontSize: 22, marginRight: 12, marginTop: 2 },
  quoteText: { color: colors.textPrimary, fontSize: 14, fontStyle: 'italic', lineHeight: 20 },
  quoteEnglish: { color: colors.textMuted, fontSize: 12, marginTop: 4 },

  streakBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, marginVertical: 4,
    padding: 14, borderRadius: 12,
  },
  streakBannerEmoji: { fontSize: 28, marginRight: 12 },
  streakBannerTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  streakBannerSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },

  checkInBtn: {
    backgroundColor: colors.brandGreen, marginHorizontal: 16, marginVertical: 8,
    padding: 18, borderRadius: 12, alignItems: 'center',
    shadowColor: colors.brandGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 12, elevation: 8,
  },
  checkInBtnDone: {
    backgroundColor: colors.charcoal3, shadowOpacity: 0, elevation: 0,
    borderWidth: 1, borderColor: colors.brandGreen,
  },
  checkInBtnSunday: {
    backgroundColor: 'rgba(157, 123, 254, 0.2)',
    borderWidth: 1, borderColor: '#9D7BFE',
    shadowColor: '#9D7BFE',
  },
  checkInText: { color: 'white', fontSize: 16, fontWeight: '600' },

  offersBanner: {
    backgroundColor: 'rgba(255, 107, 0, 0.15)',
    borderWidth: 1, borderColor: colors.saffron,
    margin: 16, marginVertical: 4, padding: 14, borderRadius: 12,
  },
  offersBannerEmoji: { fontSize: 24, marginRight: 12 },
  offersBannerTitle: { color: colors.saffron, fontSize: 14, fontWeight: '600' },
  offersBannerSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  offersBannerArrow: { color: colors.saffron, fontSize: 24 },

  bigCard: {
    backgroundColor: colors.charcoal2, margin: 16, marginVertical: 4,
    borderWidth: 1, borderColor: colors.charcoal4,
    padding: 16, borderRadius: 12
  },
  bigLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  statusBadge: {
    fontSize: 14, fontWeight: '600', alignSelf: 'flex-start',
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginVertical: 4,
    overflow: 'hidden'
  },
  activeBadge: { backgroundColor: colors.brandGreenLight, color: '#7ED99A' },
  expiredBadge: { backgroundColor: colors.redLight, color: '#FF8B7A' },
  expiryText: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  renewLink: { marginTop: 12 },
  renewLinkText: { color: colors.brandGreen, fontSize: 13, fontWeight: '600' },

  row: { flexDirection: 'row', marginTop: 8 },
  miniStat: { flex: 1, alignItems: 'center' },
  miniLabel: { fontSize: 11, color: colors.textMuted },
  miniValue: { fontSize: 16, fontWeight: '600', marginTop: 2, color: colors.textPrimary },
  badgePill: {
    backgroundColor: colors.brandGreenLight,
    padding: 8, borderRadius: 16, margin: 4
  },
  badgeText: { color: '#7ED99A' },

  menuGrid: { flexDirection: 'row', paddingHorizontal: 16, marginTop: 8, flexWrap: 'wrap' },
  menuItem: {
    width: '48%',
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: '1%', padding: 16, borderRadius: 12,
    alignItems: 'center',
  },
  menuItemEmoji: { fontSize: 28 },
  menuItemText: { color: colors.textPrimary, fontSize: 13, marginTop: 6, fontWeight: '500' },

  menuButton: {
    backgroundColor: colors.charcoal2, marginHorizontal: 16, marginVertical: 4,
    borderWidth: 1, borderColor: colors.charcoal4,
    padding: 16, borderRadius: 8, flexDirection: 'row'
  },
  menuText: { fontSize: 15, color: colors.textPrimary },
});
