import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { listPayments } from '../services/api';
import { colors } from '../utils/colors';

export default function PaymentsScreen() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    listPayments(user.id).then(r => setPayments(r.data.payments));
  }, []);

  return (
    <ScrollView style={styles.container}>
      {payments.length === 0 ? (
        <Text style={styles.empty}>No payments yet</Text>
      ) : payments.map(p => (
        <View key={p.payment_id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.receipt}>{p.receipt_number}</Text>
            <Text style={styles.amount}>₹{p.final_amount_paid}</Text>
          </View>
          <Text style={styles.plan}>{p.plan_name}</Text>
          <View style={styles.cardFooter}>
            <Text style={styles.date}>{new Date(p.created_at).toLocaleDateString('en-IN')}</Text>
            <Text style={styles.mode}>{p.payment_mode.toUpperCase()}</Text>
          </View>
          <Text style={styles.expiry}>Valid till: {new Date(p.expiry_date).toLocaleDateString('en-IN')}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  card: {
    backgroundColor: colors.charcoal2,
    borderWidth: 1, borderColor: colors.charcoal4,
    margin: 12, padding: 16, borderRadius: 12
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  receipt: { fontSize: 12, color: colors.textMuted },
  amount: { fontSize: 20, fontWeight: 'bold', color: colors.brandGreen },
  plan: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: colors.textPrimary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 13, color: colors.textSecondary },
  mode: { fontSize: 12, color: colors.brandGreen, fontWeight: '600' },
  expiry: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  empty: { textAlign: 'center', padding: 48, color: colors.textMuted },
});
