import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { listMessages, markRead } from '../services/api';
import { colors } from '../utils/colors';

export default function MessagesScreen() {
  const [messages, setMessages] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const r = await listMessages();
      setMessages(r.data.messages);
      // Mark all unread as read
      r.data.messages.filter(m => !m.is_read).forEach(m => markRead(m.id).catch(() => {}));
    } catch (e) { console.warn(e); }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const getIcon = (type, sent_by_type) => {
    if (sent_by_type === 'system') return '🤖';
    if (type === 'auto_trigger') return '🎯';
    if (sent_by_type === 'trainer') return '💪';
    if (sent_by_type === 'admin') return '👑';
    return '💬';
  };

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>
      {messages.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptyText}>You'll receive motivational messages from your trainer here</Text>
        </View>
      ) : messages.map(m => (
        <View key={m.id} style={styles.messageCard}>
          <View style={styles.messageHeader}>
            <Text style={styles.icon}>{getIcon(m.type, m.sent_by_type)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.sender}>{m.sender_name}</Text>
              <Text style={styles.time}>
                {new Date(m.sent_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </Text>
            </View>
            <View style={[styles.typeBadge, m.type === 'auto_trigger' ? styles.typeAuto : styles.typePersonal]}>
              <Text style={styles.typeBadgeText}>{m.type === 'auto_trigger' ? 'AUTO' : m.type === 'branch_wide' ? 'BRANCH' : 'PERSONAL'}</Text>
            </View>
          </View>
          <Text style={styles.messageText}>{m.message}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  empty: { padding: 48, alignItems: 'center' },
  emptyTitle: { fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  emptyText: { fontSize: 13, color: colors.textMuted, marginTop: 8, textAlign: 'center' },

  messageCard: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 12, marginBottom: 8, padding: 14, borderRadius: 12
  },
  messageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  icon: { fontSize: 24, marginRight: 12 },
  sender: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  time: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  typeAuto: { backgroundColor: colors.brandGreenLight },
  typePersonal: { backgroundColor: '#1E3A5F' },
  typeBadgeText: { fontSize: 9, color: colors.textPrimary, fontWeight: 'bold', letterSpacing: 0.5 },
  messageText: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
});
