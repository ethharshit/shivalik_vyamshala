import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import BMIScreen from '../screens/BMIScreen';
import DietScreen from '../screens/DietScreen';
import PaymentsScreen from '../screens/PaymentsScreen';
import CalendarScreen from '../screens/CalendarScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import MessagesScreen from '../screens/MessagesScreen';
import StatsScreen from '../screens/StatsScreen';
import OffersScreen from '../screens/OffersScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FeedbackScreen from '../screens/FeedbackScreen';
import { colors } from '../utils/colors';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }}>
    <ActivityIndicator size="large" color={colors.brandGreen} />
  </View>;

  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{
      headerStyle: { backgroundColor: '#000000' },
      headerTintColor: 'white',
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.charcoal },
    }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: '👤 My Profile' }} />
      <Stack.Screen name="Stats" component={StatsScreen} options={{ title: '📊 My Stats' }} />
      <Stack.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Attendance Calendar' }} />
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: '🏆 Leaderboard' }} />
      <Stack.Screen name="Offers" component={OffersScreen} options={{ title: '🎁 Offers' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: '🔔 Notifications' }} />
      <Stack.Screen name="Messages" component={MessagesScreen} options={{ title: 'Messages' }} />
      <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: '💬 Feedback' }} />
      <Stack.Screen name="BMI" component={BMIScreen} options={{ title: 'BMI Progress' }} />
      <Stack.Screen name="Diet" component={DietScreen} options={{ title: 'Diet Chart' }} />
      <Stack.Screen name="Payments" component={PaymentsScreen} options={{ title: 'Payment History' }} />
    </Stack.Navigator>
  );
}
