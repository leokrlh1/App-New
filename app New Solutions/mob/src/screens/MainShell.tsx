import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from './HomeScreen';
import { HistoryScreen } from './HistoryScreen';
import { RequestsScreen } from './RequestsScreen';
import { ProfileScreen } from './ProfileScreen';
import { MatrixScaffold } from '../components/MatrixScaffold';
import { colors } from '../theme/colors';
import type { EmployeeSession } from '../types/api';

type Services = {
  deviceId?: string;
  signOut: () => Promise<void>;
  fetchToday: (token: string) => Promise<any>;
  fetchHistory: (token: string, start: string, end: string) => Promise<any>;
  fetchMonthSheet: (token: string, month: string) => Promise<any>;
  registerTimeRecord: (token: string, input: any) => Promise<any>;
  sendAdjustmentRequest: (token: string, input: any) => Promise<any>;
};

type TabKey = 'home' | 'history' | 'requests' | 'profile';

const tabs: Array<{ key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'home', label: 'Início', icon: 'home-outline' },
  { key: 'history', label: 'Folha', icon: 'time-outline' },
  { key: 'requests', label: 'Solicitações', icon: 'document-text-outline' },
  { key: 'profile', label: 'Perfil', icon: 'person-outline' },
];

export function MainShell({ session, services }: { session: EmployeeSession; services: Services }) {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const transition = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    transition.setValue(0);
    Animated.spring(transition, {
      toValue: 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 3,
    }).start();
  }, [activeTab, transition]);

  const content = useMemo(() => {
    switch (activeTab) {
      case 'history':
        return <HistoryScreen session={session} services={services} />;
      case 'requests':
        return <RequestsScreen session={session} services={services} />;
      case 'profile':
        return <ProfileScreen session={session} services={services} />;
      case 'home':
      default:
        return (
          <HomeScreen
            session={session}
            services={services}
            onOpenRequests={() => setActiveTab('requests')}
            onOpenHistory={() => setActiveTab('history')}
            onOpenProfile={() => setActiveTab('profile')}
          />
        );
    }
  }, [activeTab, services, session]);

  return (
    <MatrixScaffold overlayOpacity={0.18}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <Animated.View
          style={[
            styles.container,
            {
              opacity: transition,
              transform: [
                {
                  translateY: transition.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {content}
        </Animated.View>

        <View style={styles.bottomWrap}>
          <View style={styles.bottomBar}>
            {tabs.map((tab) => {
              const focused = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  style={[styles.tabButton, focused && styles.tabButtonFocused]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <Ionicons
                    name={focused ? (tab.icon.replace('-outline', '') as keyof typeof Ionicons.glyphMap) : tab.icon}
                    size={18}
                    color={focused ? colors.text : colors.textMuted}
                  />
                  <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SafeAreaView>
    </MatrixScaffold>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
  },
  bottomWrap: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    backgroundColor: 'transparent',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    backgroundColor: '#000000',
  },
  tabButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabButtonFocused: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  tabLabel: {
    color: colors.textMuted,
    fontWeight: '800',
    fontSize: 12,
  },
  tabLabelFocused: {
    color: colors.text,
  },
});
