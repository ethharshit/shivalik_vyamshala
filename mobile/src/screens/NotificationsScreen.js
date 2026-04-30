import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { myAlerts, markAlertRead, requestRenewal } from '../services/api';
import { colors } from '../utils/colors';

export default function NotificationsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await myAlerts();
      setAlerts(r.data.alerts || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleTap = async (alert) => {
    if (!alert.is_read) {
      try {
        await markAlertRead(alert.alert_id);
        setAlerts(prev => prev.map(a => a.alert_id === alert.alert_id ? { ...a, is_read: true } : a));
      } catch (e) {}
    }
  };

  const handleRenewal = async () => {
    try {
      const r = await requestRenewal();
      Alert.alert('✅ Request Sent', r.data.message);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to send');
    }
  };

  const getIcon = (type) => {
    if (type?.includes('expiry') || type?.includes('renewal')) return '⏰';
    if (type?.includes('payment')) return '💳';
    if (type?.includes('streak')) return '🔥';
    if (type?.includes('badge')) return '🏅';
    if (type?.includes('offer')) return '🎁';
    return '📢';
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.brandGreen} /></View>;

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>

      <View style={styles.header}>
        <Text style={styles.title}>🔔 Notifications</Text>
        <Text style={styles.subtitle}>{alerts.length} alert(s)</Text>
      </View>

      {/* Quick Action: Renewal Request */}
      <TouchableOpacity style={styles.actionCard} onPress={handleRenewal}>
        <Text style={styles.actionEmoji}>💳</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Request Membership Renewal</Text>
          <Text style={styles.actionSub}>Notify reception that you want to renew</Text>
        </View>
        <Text style={styles.actionArrow}>›</Text>
      </TouchableOpacity>

      {alerts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🎉</Text>
          <Text style={styles.emptyTitle}>All caught up!</Text>
          <Text style={styles.emptySub}>No new notifications</Text>
        </View>
      ) : alerts.map(a => (
        <TouchableOpacity
          key={a.alert_id}
          style={[styles.alertCard, !a.is_read && styles.alertUnread]}
          onPress={() => handleTap(a)}
        >
          <Text style={styles.alertIcon}>{getIcon(a.type)}</Text>
          <View style={{ flex: 1 }}>
            <View style={styles.alertHeader}>
              <Text style={[styles.alertTitle, !a.is_read && styles.alertTitleUnread]}>{a.title || 'Notification'}</Text>
              {!a.is_read && <View style={styles.unreadDot} />}
            </View>
            {a.message && <Text style={styles.alertMessage}>{a.message}</Text>}
            <Text style={styles.alertTime}>
              {new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
            </Text>
          </View>
        </TouchableOpacity>
      ))}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.charcoal },
  header: { padding: 20, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 4 },

  empty: { padding: 48, alignItems: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  emptySub: { fontSize: 13, color: colors.textMuted, marginTop: 8 },

  actionCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.brandGreenLight,
    borderWidth: 1, borderColor: colors.brandGreen,
    margin: 16, marginTop: 8, padding: 14, borderRadius: 12,
  },
  actionEmoji: { fontSize: 28, marginRight: 12 },
  actionTitle: { color: '#7ED99A', fontSize: 14, fontWeight: '600' },
  actionSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  actionArrow: { color: '#7ED99A', fontSize: 24 },

  alertCard: {
    flexDirection: 'row',
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    marginHorizontal: 16, marginVertical: 4,
    padding: 14, borderRadius: 12,
  },
  alertUnread: {
    borderLeftWidth: 4,
    borderLeftColor: colors.brandGreen,
  },
  alertIcon: { fontSize: 24, marginRight: 12 },
  alertHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  alertTitle: { fontSize: 14, color: colors.textSecondary },
  alertTitleUnread: { color: colors.textPrimary, fontWeight: '600' },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.brandGreen,
  },
  alertMessage: { fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 18 },
  alertTime: { fontSize: 11, color: colors.textMuted, marginTop: 8 },
});
