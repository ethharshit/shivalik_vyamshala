import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { listActiveOffers } from '../services/api';
import { colors } from '../utils/colors';

export default function OffersScreen() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const r = await listActiveOffers();
      setOffers(r.data.offers || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.brandGreen} /></View>;

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>
      <View style={styles.header}>
        <Text style={styles.title}>🎁 Active Offers</Text>
        <Text style={styles.subtitle}>{offers.length} offer(s) available</Text>
      </View>

      {offers.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🎁</Text>
          <Text style={styles.emptyTitle}>No active offers right now</Text>
          <Text style={styles.emptySub}>Check back during festivals for exclusive discounts!</Text>
        </View>
      ) : (
        offers.map(o => {
          const daysLeft = Math.ceil((new Date(o.valid_till) - new Date()) / (1000 * 60 * 60 * 24));
          let discountText = '';
          if (o.offer_type === 'percent') discountText = `${o.discount_value}% OFF`;
          else if (o.offer_type === 'flat') discountText = `₹${o.discount_value} OFF`;
          else if (o.offer_type === 'free_days') discountText = `+${o.discount_value} FREE DAYS`;

          return (
            <View key={o.offer_id} style={styles.card}>
              {o.festival_tag && (
                <View style={styles.festivalTag}>
                  <Text style={styles.festivalText}>🎉 {o.festival_tag}</Text>
                </View>
              )}

              <Text style={styles.cardTitle}>{o.title}</Text>
              {o.description && <Text style={styles.cardDesc}>{o.description}</Text>}

              {discountText && (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{discountText}</Text>
                </View>
              )}

              <View style={styles.cardFooter}>
                <Text style={styles.validity}>
                  Valid till: {new Date(o.valid_till).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </Text>
                {daysLeft <= 7 && daysLeft > 0 && (
                  <Text style={styles.urgency}>⏰ Only {daysLeft} day{daysLeft > 1 ? 's' : ''} left!</Text>
                )}
              </View>

              <View style={styles.contactNote}>
                <Text style={styles.contactText}>
                  💬 Contact reception to claim this offer
                </Text>
              </View>
            </View>
          );
        })
      )}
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
  emptySub: { fontSize: 13, color: colors.textMuted, marginTop: 8, textAlign: 'center' },

  card: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 16, marginVertical: 8, padding: 16, borderRadius: 12,
    position: 'relative',
  },
  festivalTag: {
    backgroundColor: colors.saffron,
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, marginBottom: 8,
  },
  festivalText: { color: 'white', fontSize: 11, fontWeight: '700' },

  cardTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary },
  cardDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 6, lineHeight: 18 },

  discountBadge: {
    backgroundColor: 'rgba(34, 168, 69, 0.2)',
    borderWidth: 1, borderColor: colors.brandGreen,
    alignSelf: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 8, marginTop: 12,
  },
  discountText: { color: '#7ED99A', fontSize: 18, fontWeight: 'bold' },

  cardFooter: { marginTop: 12 },
  validity: { fontSize: 12, color: colors.textMuted },
  urgency: { fontSize: 12, color: '#FF8C32', fontWeight: '600', marginTop: 4 },

  contactNote: {
    marginTop: 12, padding: 10,
    backgroundColor: colors.charcoal3,
    borderRadius: 8,
  },
  contactText: { color: colors.textSecondary, fontSize: 12 },
});
