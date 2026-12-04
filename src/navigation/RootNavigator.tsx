import React, { useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AppNavigator from './AppNavigator';
import MainNavigator from './MainNavigator';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator();

/**
 * Chooses the entry point once per launch.
 *
 * A member with a stored session goes straight to the app; a first-time
 * visitor starts the assessment. The decision is captured after the session
 * check resolves and then frozen, so signing in during onboarding does not
 * yank the user out of the flow they are in the middle of.
 */
export default function RootNavigator() {
  const { user, isLoading } = useAuth();
  const initialRoute = useRef<'Onboarding' | 'Main' | null>(null);

  // An unverified email/password account has a valid session but must finish
  // verification before it can reach protected profile/app screens.
  const needsVerification = Boolean(user && user.emailVerified === false);

  if (initialRoute.current === null && !isLoading) {
    initialRoute.current = needsVerification ? 'Onboarding' : user ? 'Main' : 'Onboarding';
  }

  if (initialRoute.current === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
        <ActivityIndicator color={colors.deepTeal} />
      </View>
    );
  }

  return (
    <Stack.Navigator id="Root" initialRouteName={initialRoute.current} screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="Onboarding"
        component={AppNavigator}
        initialParams={needsVerification ? { initialRouteName: 'AccountSetup', initialParams: { mode: 'signin', source: 'verification' } } : undefined}
      />
      <Stack.Screen name="Main" component={MainNavigator} />
    </Stack.Navigator>
  );
}
