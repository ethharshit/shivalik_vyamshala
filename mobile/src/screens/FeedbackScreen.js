import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { submitFeedback, myFeedback } from '../services/api';
import { colors } from '../utils/colors';

const TYPES = [
  { value: 'general', label: '💬 General', color: colors.brandGreen },
  { value: 'complaint', label: '😞 Complaint', color: '#E74C3C' },
  { value: 'suggestion', label: '💡 Suggestion', color: '#F5C842' },
  { value: 'compliment', label: '👏 Compliment', color: colors.brandGreen },
  { value: 'equipment', label: '🏋️ Equipment', color: '#FF8C32' },
  { value: 'staff', label: '👔 Staff', color: '#9D7BFE' },
  { value: 'cleanliness', label: '🧼 Cleanliness', color: '#3B82F6' },
];

export default function FeedbackScreen() {
  const [showForm, setShowForm] = useState(false);
  const [previous, setPrevious] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [type, setType] = useState('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const r = await myFeedback();
      setPrevious(r.data.feedback || []);
    } catch (e) {}
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true); await load(); setRefreshing(false);
  };

  const reset = () => {
    setSubject(''); setMessage(''); setRating(0); setType('general'); setIsAnonymous(false); setShowForm(false);
  };

  const handleSubmit = async () => {
    if (message.trim().length < 5) {
      return Alert.alert('Error', 'Please write at least 5 characters');
    }
    setSubmitting(true);
    try {
      await submitFeedback({ type, subject, message, rating: rating || null, is_anonymous: isAnonymous });
      Alert.alert('✅ Thank You!', 'Your feedback has been submitted. We will respond soon.');
      reset();
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to submit');
    } finally { setSubmitting(false); }
  };

  return (
    <ScrollView style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brandGreen} />}>

      {!showForm ? (
        <TouchableOpacity style={styles.newBtn} onPress={() => setShowForm(true)}>
          <Text style={styles.newBtnText}>✏️ Submit New Feedback</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.form}>
          <Text style={styles.formTitle}>Share your feedback</Text>

          <Text style={styles.label}>Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
            {TYPES.map(t => (
              <TouchableOpacity
                key={t.value}
                onPress={() => setType(t.value)}
                style={[styles.typeChip, type === t.value && { borderColor: t.color, backgroundColor: t.color + '30' }]}
              >
                <Text style={[styles.typeChipText, type === t.value && { color: t.color }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Subject (optional)</Text>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Brief subject"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={200}
          />

          <Text style={styles.label}>Your message *</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Tell us what's on your mind..."
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { height: 120, textAlignVertical: 'top' }]}
            multiline
          />

          <Text style={styles.label}>Rate your overall experience (optional)</Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map(n => (
              <TouchableOpacity key={n} onPress={() => setRating(n === rating ? 0 : n)}>
                <Text style={styles.star}>{n <= rating ? '⭐' : '☆'}</Text>
              </TouchableOpacity>
            ))}
            {rating > 0 && <Text style={styles.ratingText}> {rating}/5</Text>}
          </View>

          <TouchableOpacity onPress={() => setIsAnonymous(!isAnonymous)} style={styles.anonRow}>
            <Text style={styles.checkboxBox}>{isAnonymous ? '☑' : '☐'}</Text>
            <Text style={styles.anonText}>Submit anonymously (admin won't see your name)</Text>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitText}>{submitting ? 'Submitting...' : 'Submit Feedback'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={reset}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Past feedback */}
      {previous.length > 0 && (
        <View style={{ marginTop: 8 }}>
          <Text style={styles.sectionTitle}>Your Past Feedback ({previous.length})</Text>
          {previous.map(f => {
            const typeMeta = TYPES.find(t => t.value === f.type) || TYPES[0];
            return (
              <View key={f.feedback_id} style={styles.feedbackCard}>
                <View style={styles.feedbackHeader}>
                  <Text style={[styles.feedbackType, { color: typeMeta.color }]}>{typeMeta.label}</Text>
                  <Text style={[styles.feedbackStatus,
                    f.status === 'resolved' && { color: colors.brandGreen },
                    f.status === 'open' && { color: '#FF8C32' },
                  ]}>
                    {f.status.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
                {f.subject && <Text style={styles.feedbackSubject}>{f.subject}</Text>}
                <Text style={styles.feedbackMessage}>{f.message}</Text>
                <Text style={styles.feedbackDate}>
                  {new Date(f.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                </Text>
                {f.admin_response && (
                  <View style={styles.responseBox}>
                    <Text style={styles.responseHeader}>💬 Admin Response:</Text>
                    <Text style={styles.responseText}>{f.admin_response}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.charcoal },
  newBtn: {
    backgroundColor: colors.brandGreen, margin: 16,
    padding: 18, borderRadius: 12, alignItems: 'center',
    shadowColor: colors.brandGreen, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 6,
  },
  newBtnText: { color: 'white', fontSize: 16, fontWeight: '600' },
  form: {
    backgroundColor: colors.charcoal2, margin: 16, padding: 16, borderRadius: 12,
    borderWidth: 1, borderColor: colors.charcoal4
  },
  formTitle: { fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: 16 },
  label: { fontSize: 13, color: colors.textSecondary, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: colors.charcoal3, borderWidth: 1, borderColor: colors.charcoal4,
    borderRadius: 8, padding: 12, color: colors.textPrimary, fontSize: 14
  },
  typeRow: { marginBottom: 4 },
  typeChip: {
    borderWidth: 1, borderColor: colors.charcoal4,
    borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6,
    marginRight: 8, backgroundColor: colors.charcoal3
  },
  typeChipText: { color: colors.textSecondary, fontSize: 13 },
  starRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  star: { fontSize: 30, marginRight: 6 },
  ratingText: { color: colors.textPrimary, fontSize: 14, marginLeft: 8 },
  anonRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 12 },
  checkboxBox: { fontSize: 18, color: colors.brandGreen, marginRight: 8 },
  anonText: { color: colors.textSecondary, fontSize: 13 },
  submitBtn: {
    flex: 1, backgroundColor: colors.brandGreen,
    padding: 14, borderRadius: 8, alignItems: 'center'
  },
  submitText: { color: 'white', fontWeight: '600' },
  cancelBtn: {
    paddingHorizontal: 20, padding: 14, borderRadius: 8,
    borderWidth: 1, borderColor: colors.charcoal4, alignItems: 'center'
  },
  cancelText: { color: colors.textSecondary },
  sectionTitle: {
    fontSize: 13, color: colors.textMuted, padding: 16, paddingBottom: 8,
    textTransform: 'uppercase', letterSpacing: 0.5
  },
  feedbackCard: {
    backgroundColor: colors.charcoal2, marginHorizontal: 16, marginBottom: 8,
    padding: 14, borderRadius: 10,
    borderWidth: 1, borderColor: colors.charcoal4,
  },
  feedbackHeader: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6
  },
  feedbackType: { fontSize: 13, fontWeight: '600' },
  feedbackStatus: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  feedbackSubject: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 },
  feedbackMessage: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  feedbackDate: { fontSize: 11, color: colors.textMuted, marginTop: 6 },
  responseBox: {
    marginTop: 10, padding: 10, backgroundColor: colors.brandGreenLight,
    borderRadius: 6, borderLeftWidth: 3, borderLeftColor: colors.brandGreen
  },
  responseHeader: { fontSize: 12, color: '#A8E5BB', fontWeight: '600', marginBottom: 4 },
  responseText: { fontSize: 13, color: '#A8E5BB' },
});
