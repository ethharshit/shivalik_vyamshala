import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { sendOTP, verifyOTP } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { colors } from '../utils/colors';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSendOTP = async () => {
    if (phone.length < 10) return Alert.alert('Error', 'Please enter a valid phone number');
    setLoading(true);
    try {
      const r = await sendOTP(phone);
      if (r.data.devOTP) {
        Alert.alert('Dev OTP', `Use OTP: ${r.data.devOTP}`);
      }
      setStep('otp');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to send OTP');
    } finally { setLoading(false); }
  };

  const handleVerify = async () => {
    setLoading(true);
    try {
      const r = await verifyOTP(phone, code);
      await login(r.data.accessToken, r.data.refreshToken, r.data.user);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>SV</Text>
        </View>
        <Text style={styles.title}>Shivalik Vyamshala</Text>
        <Text style={styles.subtitle}>शिवालिक व्यामशाला</Text>
        <Text style={styles.tagline}>स्वस्थ रहो, मजबूत रहो 💪</Text>

        {step === 'phone' ? (
          <>
            <Text style={styles.label}>Enter your registered phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit phone number"
              keyboardType="phone-pad"
              maxLength={10}
            />
            <TouchableOpacity style={styles.button} onPress={handleSendOTP} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Sending...' : 'Send OTP'}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>Enter 6-digit OTP</Text>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={setCode}
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity style={styles.button} onPress={handleVerify} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Verifying...' : 'Verify & Login'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setStep('phone'); setCode(''); }} style={styles.linkButton}>
              <Text style={styles.linkText}>← Change phone</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  logoBox: {
    width: 80, height: 80, borderRadius: 16,
    backgroundColor: colors.brandGreen,
    alignItems: 'center', justifyContent: 'center',
    alignSelf: 'center', marginBottom: 24
  },
  logoText: { color: 'white', fontSize: 32, fontWeight: 'bold' },
  title: { color: 'white', fontSize: 28, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { color: colors.brandGreen, fontSize: 18, textAlign: 'center', marginTop: 4 },
  tagline: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 8, marginBottom: 32 },
  label: { color: colors.textPrimary, fontSize: 14, marginBottom: 8 },
  input: {
    backgroundColor: 'white', borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 16
  },
  button: {
    backgroundColor: colors.brandGreen, padding: 16, borderRadius: 8, alignItems: 'center'
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  linkButton: { marginTop: 16, alignItems: 'center' },
  linkText: { color: colors.brandGreen, fontSize: 14 },
});
