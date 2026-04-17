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

type ActivityOption = {
  label: string;
  value: number;
};

type PlanPayload = {
  goal?: string | null;
  goal_label?: string | null;
  daily_calorie_target?: number | null;
  sodium_limit?: number | null;
  sugar_limit?: number | null;
};

const DEFAULT_SUGAR_LIMIT = 25;
const DEFAULT_SODIUM_LIMIT = 1500;
const DEFICIT_OPTIONS = [10, 15, 20];
const ACTIVITY_OPTIONS: ActivityOption[] = [
  { label: 'Sedentary', value: 1.2 },
  { label: 'Light', value: 1.375 },
  { label: 'Moderate', value: 1.55 },
  { label: 'Active', value: 1.725 },
  { label: 'Very Active', value: 1.9 },
];

export default function GoalSetting() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingPlan, setSavingPlan] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [activityFactor, setActivityFactor] = useState(ACTIVITY_OPTIONS[1].value);
  const [deficitPercent, setDeficitPercent] = useState(15);
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customSodium, setCustomSodium] = useState('');
  const [customSugar, setCustomSugar] = useState('');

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

  const canComputeTdee = Boolean(
    profile?.weight && profile?.height && profile?.age
  );

  const tdee = useMemo(() => {
    if (!canComputeTdee) {
      return null;
    }

    const weight = profile?.weight ?? 0;
    const height = profile?.height ?? 0;
    const age = profile?.age ?? 0;
    const base = 10 * weight + 6.25 * height - 5 * age;
    const bmr = sex === 'male' ? base + 5 : base - 161;

    return Math.round(bmr * activityFactor);
  }, [activityFactor, canComputeTdee, profile?.age, profile?.height, profile?.weight, sex]);

  const weightLossTarget = useMemo(() => {
    if (!tdee) {
      return null;
    }

    return Math.max(0, Math.round(tdee * (1 - deficitPercent / 100)));
  }, [deficitPercent, tdee]);

  const handleApplyPlan = async (planId: string, payload: PlanPayload) => {
    if (!session?.user.id) {
      setPlanError('Sign in to update your plan.');
      return;
    }

    setSavingPlan(planId);
    setPlanError(null);
    setPlanNotice(null);

    const { data, error } = await supabase
      .from('users')
      .update(payload)
      .eq('id', session.user.id)
      .select('*')
      .single();

    if (error) {
      setPlanError(error.message);
    } else {
      setProfile((data ?? null) as UserProfile | null);
      setPlanNotice('Plan updated successfully.');
    }

    setSavingPlan(null);
  };

  const handleApplyWeightLoss = async () => {
    if (!weightLossTarget) {
      setPlanError('Add age, height, and weight to calculate your TDEE.');
      return;
    }

    await handleApplyPlan('weight-loss', {
      goal: 'weight_loss',
      goal_label: `Weight loss (${deficitPercent}% deficit)`,
      daily_calorie_target: weightLossTarget,
    });
  };

  const handleApplyLowSugar = async () => {
    await handleApplyPlan('low-sugar', {
      goal: 'low_sugar',
      goal_label: 'Less sugar',
      sugar_limit: DEFAULT_SUGAR_LIMIT,
    });
  };

  const handleApplyLowSodium = async () => {
    await handleApplyPlan('low-sodium', {
      goal: 'low_sodium',
      goal_label: 'Less sodium',
      sodium_limit: DEFAULT_SODIUM_LIMIT,
    });
  };

  const handleApplyLowSugarSodium = async () => {
    await handleApplyPlan('low-sugar-sodium', {
      goal: 'low_sugar_sodium',
      goal_label: 'Less sugar & sodium',
      sugar_limit: DEFAULT_SUGAR_LIMIT,
      sodium_limit: DEFAULT_SODIUM_LIMIT,
    });
  };

  const handleApplyCustom = async () => {
    const trimmedName = customName.trim();
    const trimmedCalories = customCalories.trim();
    const trimmedSodium = customSodium.trim();
    const trimmedSugar = customSugar.trim();

    if (!trimmedCalories || !trimmedSodium || !trimmedSugar) {
      setPlanError('Fill out all custom plan values.');
      return;
    }

    const parsedCalories = Number(trimmedCalories);
    const parsedSodium = Number(trimmedSodium);
    const parsedSugar = Number(trimmedSugar);

    if (
      Number.isNaN(parsedCalories) ||
      Number.isNaN(parsedSodium) ||
      Number.isNaN(parsedSugar)
    ) {
      setPlanError('Custom values must be numbers.');
      return;
    }

    await handleApplyPlan('custom', {
      goal: 'custom',
      goal_label: trimmedName || 'Custom plan',
      daily_calorie_target: parsedCalories,
      sodium_limit: parsedSodium,
      sugar_limit: parsedSugar,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          onPress={() => router.back()}>
          <MaterialIcons name="chevron-left" size={22} color="#1A1A1A" />
        </Pressable>
        <Text style={styles.topLabel}>Goal Setting</Text>
        <View style={styles.circleButtonPlaceholder} />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Choose your plan</Text>
        <Text style={styles.sectionSubtitle}>
          Apply a plan to update your targets. You can edit them anytime.
        </Text>
      </View>

      {!session ? (
        <View style={styles.sectionCard}>
          <Text style={styles.emptyText}>Sign in to manage your plans.</Text>
        </View>
      ) : null}

      {profileLoading ? (
        <View style={styles.sectionCard}>
          <ActivityIndicator color="#1A1A1A" />
        </View>
      ) : null}

      {profileError ? (
        <Text style={styles.errorText}>{profileError}</Text>
      ) : null}

      {planError ? <Text style={styles.errorText}>{planError}</Text> : null}
      {planNotice ? <Text style={styles.noticeText}>{planNotice}</Text> : null}

      <View style={styles.planCard}>
        <View style={styles.planHeader}>
          <Text style={styles.planTitle}>Weight loss (TDEE deficit)</Text>
          <View style={styles.planTag}>
            <Text style={styles.planTagText}>TDEE</Text>
          </View>
        </View>
        <Text style={styles.planDescription}>
          We estimate your maintenance calories and apply a deficit.
        </Text>
        {!canComputeTdee ? (
          <Text style={styles.planHint}>
            Add age, height, and weight in your profile to calculate this plan.
          </Text>
        ) : (
          <Text style={styles.planMetric}>
            Estimated target: {weightLossTarget} kcal/day
          </Text>
        )}

        <View style={styles.optionGroup}>
          <Text style={styles.optionLabel}>Sex</Text>
          <View style={styles.optionRow}>
            {(['female', 'male'] as const).map((value) => (
              <Pressable
                key={value}
                style={({ pressed }) => [
                  styles.optionChip,
                  sex === value && styles.optionChipActive,
                  pressed && styles.pressed,
                ]}
                onPress={() => setSex(value)}>
                <Text
                  style={[
                    styles.optionChipText,
                    sex === value && styles.optionChipTextActive,
                  ]}>
                  {value === 'female' ? 'Female' : 'Male'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.optionGroup}>
          <Text style={styles.optionLabel}>Activity level</Text>
          <View style={styles.optionRowWrap}>
            {ACTIVITY_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={({ pressed }) => [
                  styles.optionChip,
                  activityFactor === option.value && styles.optionChipActive,
                  pressed && styles.pressed,
                ]}
                onPress={() => setActivityFactor(option.value)}>
                <Text
                  style={[
                    styles.optionChipText,
                    activityFactor === option.value && styles.optionChipTextActive,
                  ]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.optionGroup}>
          <Text style={styles.optionLabel}>Deficit</Text>
          <View style={styles.optionRow}>
            {DEFICIT_OPTIONS.map((option) => (
              <Pressable
                key={option}
                style={({ pressed }) => [
                  styles.optionChip,
                  deficitPercent === option && styles.optionChipActive,
                  pressed && styles.pressed,
                ]}
                onPress={() => setDeficitPercent(option)}>
                <Text
                  style={[
                    styles.optionChipText,
                    deficitPercent === option && styles.optionChipTextActive,
                  ]}>
                  {option}%
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.planButton,
            pressed && styles.pressed,
          ]}
          onPress={handleApplyWeightLoss}
          disabled={savingPlan === 'weight-loss'}>
          {savingPlan === 'weight-loss' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.planButtonText}>Apply plan</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.planTitle}>Less sugar</Text>
        <Text style={styles.planDescription}>
          Target: {DEFAULT_SUGAR_LIMIT}g sugar per day.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.planButton, pressed && styles.pressed]}
          onPress={handleApplyLowSugar}
          disabled={savingPlan === 'low-sugar'}>
          {savingPlan === 'low-sugar' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.planButtonText}>Apply plan</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.planTitle}>Less sodium</Text>
        <Text style={styles.planDescription}>
          Target: {DEFAULT_SODIUM_LIMIT}mg sodium per day.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.planButton, pressed && styles.pressed]}
          onPress={handleApplyLowSodium}
          disabled={savingPlan === 'low-sodium'}>
          {savingPlan === 'low-sodium' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.planButtonText}>Apply plan</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.planTitle}>Less sugar & sodium</Text>
        <Text style={styles.planDescription}>
          Targets: {DEFAULT_SUGAR_LIMIT}g sugar, {DEFAULT_SODIUM_LIMIT}mg sodium.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.planButton, pressed && styles.pressed]}
          onPress={handleApplyLowSugarSodium}
          disabled={savingPlan === 'low-sugar-sodium'}>
          {savingPlan === 'low-sugar-sodium' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.planButtonText}>Apply plan</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.planTitle}>Custom plan</Text>
        <Text style={styles.planDescription}>
          Define your own targets for calories, sodium, and sugar.
        </Text>
        <View style={styles.customField}>
          <Text style={styles.customLabel}>Plan name</Text>
          <TextInput
            style={styles.customInput}
            value={customName}
            onChangeText={setCustomName}
            placeholder="e.g. Lean balance"
            placeholderTextColor="#9A9A9A"
          />
        </View>
        <View style={styles.customField}>
          <Text style={styles.customLabel}>Daily calories</Text>
          <TextInput
            style={styles.customInput}
            value={customCalories}
            onChangeText={setCustomCalories}
            placeholder="e.g. 1900"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
        </View>
        <View style={styles.customFieldRow}>
          <View style={styles.customFieldHalf}>
            <Text style={styles.customLabel}>Sodium (mg)</Text>
            <TextInput
              style={styles.customInput}
              value={customSodium}
              onChangeText={setCustomSodium}
              placeholder="1500"
              placeholderTextColor="#9A9A9A"
              keyboardType="numeric"
            />
          </View>
          <View style={styles.customFieldHalf}>
            <Text style={styles.customLabel}>Sugar (g)</Text>
            <TextInput
              style={styles.customInput}
              value={customSugar}
              onChangeText={setCustomSugar}
              placeholder="25"
              placeholderTextColor="#9A9A9A"
              keyboardType="numeric"
            />
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [styles.planButton, pressed && styles.pressed]}
          onPress={handleApplyCustom}
          disabled={savingPlan === 'custom'}>
          {savingPlan === 'custom' ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.planButtonText}>Apply custom plan</Text>
          )}
        </Pressable>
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
    paddingBottom: 40,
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
  circleButtonPlaceholder: {
    width: 34,
    height: 34,
  },
  pressed: {
    opacity: 0.85,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#777777',
    marginTop: 6,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    marginBottom: 14,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  planTag: {
    backgroundColor: '#F4E2D3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  planTagText: {
    fontSize: 11,
    color: '#8A4E21',
    fontWeight: '600',
  },
  planDescription: {
    fontSize: 13,
    color: '#6B6B6B',
    marginTop: 6,
  },
  planHint: {
    fontSize: 12,
    color: '#8A4E21',
    marginTop: 8,
  },
  planMetric: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
    marginTop: 8,
  },
  optionGroup: {
    marginTop: 12,
  },
  optionLabel: {
    fontSize: 12,
    color: '#6B4E3D',
    marginBottom: 6,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    backgroundColor: '#F7F3EE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  optionChipActive: {
    backgroundColor: '#1A1A1A',
    borderColor: '#1A1A1A',
  },
  optionChipText: {
    fontSize: 12,
    color: '#6B4E3D',
    fontWeight: '600',
  },
  optionChipTextActive: {
    color: '#FFFFFF',
  },
  planButton: {
    marginTop: 14,
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  planButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  customField: {
    marginTop: 12,
  },
  customFieldRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  customFieldHalf: {
    flex: 1,
  },
  customLabel: {
    fontSize: 12,
    color: '#6B4E3D',
    marginBottom: 6,
  },
  customInput: {
    backgroundColor: '#F7F3EE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    fontSize: 14,
    color: '#1A1A1A',
  },
  emptyText: {
    fontSize: 14,
    color: '#5A5A5A',
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 10,
  },
  noticeText: {
    color: '#1A1A1A',
    fontSize: 13,
    marginBottom: 10,
  },
});
