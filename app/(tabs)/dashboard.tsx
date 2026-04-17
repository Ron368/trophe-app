import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { Session } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';

type UserProfile = {
  id: string;
  email: string | null;
  age: number | null;
  weight: number | null;
  goal: string | null;
  goal_label?: string | null;
  daily_calorie_target: number | null;
  sodium_limit: number | null;
  sugar_limit: number | null;
  height?: number | null;
  full_name?: string | null;
};

type ActionItem = {
  label: string;
  icon: string;
  onPress?: () => void;
  tone?: 'default' | 'danger';
};

export default function Dashboard() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        setSession(data.session);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user.id) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    const loadProfile = async () => {
      setProfileLoading(true);
      setProfileError(null);

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .limit(1)
        .maybeSingle();

      if (error) {
        setProfile(null);
        setProfileError(error.message);
      } else {
        setProfile((data ?? null) as UserProfile | null);
      }

      setProfileLoading(false);
    };

    loadProfile();
  }, [session?.user.id]);

  const displayName = useMemo(() => {
    const fromProfile = profile?.full_name?.trim();
    if (fromProfile) {
      return fromProfile;
    }

    const email = profile?.email ?? session?.user.email ?? '';
    if (!email) {
      return 'Profile';
    }

    const base = email.split('@')[0];
    return base
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }, [profile?.full_name, profile?.email, session?.user.email]);

  const goalLabel = useMemo(() => {
    if (profile?.goal_label) {
      return profile.goal_label;
    }

    if (!profile?.goal) {
      return null;
    }

    return profile.goal
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }, [profile?.goal, profile?.goal_label]);

  const handleSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    setSigningOut(false);
  };

  const handleStartEdit = () => {
    setEditName(profile?.full_name ?? '');
    setEditHeight(profile?.height ? String(profile.height) : '');
    setEditAge(profile?.age ? String(profile.age) : '');
    setEditWeight(profile?.weight ? String(profile.weight) : '');
    setProfileError(null);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditName('');
    setEditHeight('');
    setEditAge('');
    setEditWeight('');
    setProfileError(null);
  };

  const handleSaveProfile = async () => {
    if (!session?.user.id) {
      return;
    }

    const trimmedName = editName.trim();
    const trimmedHeight = editHeight.trim();
    const trimmedAge = editAge.trim();
    const trimmedWeight = editWeight.trim();
    const parsedHeight = trimmedHeight ? Number(trimmedHeight) : null;
    const parsedAge = trimmedAge ? Number(trimmedAge) : null;
    const parsedWeight = trimmedWeight ? Number(trimmedWeight) : null;

    if (trimmedHeight && Number.isNaN(parsedHeight)) {
      setProfileError('Height must be a number.');
      return;
    }

    if (trimmedAge && Number.isNaN(parsedAge)) {
      setProfileError('Age must be a number.');
      return;
    }

    if (trimmedWeight && Number.isNaN(parsedWeight)) {
      setProfileError('Weight must be a number.');
      return;
    }

    setSavingProfile(true);
    setProfileError(null);

    const { data, error } = await supabase
      .from('users')
      .update({
        full_name: trimmedName || null,
        height: parsedHeight,
        age: parsedAge,
        weight: parsedWeight,
      })
      .eq('id', session.user.id)
      .select('*')
      .single();

    if (error) {
      setProfileError(error.message);
    } else {
      setProfile((data ?? null) as UserProfile | null);
      setIsEditing(false);
    }

    setSavingProfile(false);
  };

  const actions: ActionItem[] = [
    { label: 'Manage Account', icon: 'person-outline' },
    { label: 'Goal Setting', icon: 'flag', onPress: () => router.push('/goal-setting') },
    { label: 'Renew Plans', icon: 'star-outline' },
    { label: 'Settings', icon: 'settings' },
    { label: 'Help & Feedback', icon: 'help-outline' },
    { label: 'Log Out', icon: 'logout', onPress: handleSignOut, tone: 'danger' },
  ];

  const weightLabel = profile?.weight ? `${profile.weight}kg` : 'Not set';
  const ageLabel = profile?.age ? `${profile.age} years` : 'Not set';
  const heightLabel = profile?.height ? `${profile.height}cm` : 'Not set';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          onPress={() => router.push('/')}>
          <MaterialIcons name="chevron-left" size={22} color="#1A1A1A" />
        </Pressable>
        <Text style={styles.topLabel}>User Dashboard</Text>
        <Pressable
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          onPress={isEditing ? handleCancelEdit : handleStartEdit}
          disabled={!session}>
          <MaterialIcons
            name={isEditing ? 'close' : 'edit'}
            size={20}
            color="#1A1A1A"
          />
        </Pressable>
      </View>

      <View style={styles.profileCard}>
        {profileLoading ? (
          <ActivityIndicator color="#1A1A1A" />
        ) : !session ? (
          <Text style={styles.emptyText}>Sign in to view your profile.</Text>
        ) : (
          <>
            <View style={styles.avatarRing}>
              <MaterialIcons name="person" size={46} color="#1A1A1A" />
            </View>
            <Text style={styles.profileTitle}>{displayName}</Text>
            <Text style={styles.profileSubtitle}>
              {profile?.email ?? session.user.email}
            </Text>
            {isEditing ? (
              <View style={styles.editSection}>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Full name</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Enter your name"
                    placeholderTextColor="#9A9A9A"
                  />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Height (cm)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editHeight}
                    onChangeText={setEditHeight}
                    placeholder="e.g. 170"
                    placeholderTextColor="#9A9A9A"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Age</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editAge}
                    onChangeText={setEditAge}
                    placeholder="e.g. 21"
                    placeholderTextColor="#9A9A9A"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Weight (kg)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editWeight}
                    onChangeText={setEditWeight}
                    placeholder="e.g. 60"
                    placeholderTextColor="#9A9A9A"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.editActions}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.editButtonGhost,
                      pressed && styles.pressed,
                    ]}
                    onPress={handleCancelEdit}
                    disabled={savingProfile}>
                    <Text style={styles.editButtonGhostText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.editButtonPrimary,
                      pressed && styles.pressed,
                    ]}
                    onPress={handleSaveProfile}
                    disabled={savingProfile}>
                    {savingProfile ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.editButtonPrimaryText}>Save</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}
            {goalLabel ? (
              <View style={styles.goalPill}>
                <Text style={styles.goalText}>{goalLabel}</Text>
              </View>
            ) : null}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Weight</Text>
                <Text style={styles.statValue}>{weightLabel}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Age</Text>
                <Text style={styles.statValue}>{ageLabel}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Height</Text>
                <Text style={styles.statValue}>{heightLabel}</Text>
              </View>
            </View>
          </>
        )}
        {profileError ? (
          <Text style={styles.errorText}>{profileError}</Text>
        ) : null}
      </View>

      <View style={styles.actionsCard}>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            style={({ pressed }) => [
              styles.actionRow,
              pressed && styles.actionPressed,
            ]}
            onPress={action.onPress}
            disabled={!action.onPress || signingOut}>
            <View
              style={[
                styles.actionIcon,
                action.tone === 'danger' && styles.actionIconDanger,
              ]}>
              <MaterialIcons
                name={action.icon as never}
                size={20}
                color={action.tone === 'danger' ? '#B42318' : '#1A1A1A'}
              />
            </View>
            <Text
              style={[
                styles.actionLabel,
                action.tone === 'danger' && styles.actionLabelDanger,
              ]}>
              {signingOut && action.label === 'Log Out' ? 'Logging out...' : action.label}
            </Text>
            <MaterialIcons name="chevron-right" size={20} color="#9A9A9A" />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F2EF',
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  topLabel: {
    fontSize: 13,
    color: '#8A8A8A',
    letterSpacing: 0.3,
  },
  circleButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E6E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFE7DD',
    marginBottom: 18,
  },
  avatarRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  profileTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  profileSubtitle: {
    fontSize: 13,
    color: '#777777',
    marginTop: 4,
  },
  editSection: {
    width: '100%',
    marginTop: 14,
    gap: 12,
  },
  editField: {
    width: '100%',
  },
  editLabel: {
    fontSize: 12,
    color: '#6B4E3D',
    marginBottom: 6,
  },
  editInput: {
    backgroundColor: '#F7F3EE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    fontSize: 14,
    color: '#1A1A1A',
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  editButtonGhost: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D6CCC0',
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  editButtonGhostText: {
    color: '#6B4E3D',
    fontWeight: '600',
  },
  editButtonPrimary: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  editButtonPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  goalPill: {
    backgroundColor: '#F4E2D3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 10,
  },
  goalText: {
    fontSize: 12,
    color: '#8A4E21',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4E2D3',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 14,
    width: '100%',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#6B4E3D',
    marginBottom: 3,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#E0BFA5',
  },
  actionsCard: {
    gap: 10,
  },
  actionRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F7F3EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  actionIconDanger: {
    backgroundColor: '#FDECEC',
  },
  actionLabel: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  actionLabelDanger: {
    color: '#B42318',
  },
  emptyText: {
    fontSize: 14,
    color: '#5A5A5A',
  },
  errorText: {
    marginTop: 12,
    fontSize: 12,
    color: '#B42318',
    textAlign: 'center',
  },
});
