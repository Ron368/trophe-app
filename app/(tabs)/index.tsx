import CalorieCard from '@/components/CalorieCard';
import Header from '@/components/Header';
import MacroSummary from '@/components/MacroSummary';
import MealCard from '@/components/MealCard';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import type { Session } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Meal = {
  id: string;
  meal_type: string | null;
  date: string | null;
  created_at: string | null;
};

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

export default function Home() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealsLoading, setMealsLoading] = useState(false);
  const [mealsError, setMealsError] = useState<string | null>(null);
  const [mealAction, setMealAction] = useState<string | null>(null);
  const [calorieTarget, setCalorieTarget] = useState<number | null>(null);
  const [targetLoading, setTargetLoading] = useState(false);
  const [consumedCalories, setConsumedCalories] = useState(0);
  const [consumedMacros, setConsumedMacros] = useState({
    protein: 0,
    carbs: 0,
    fats: 0,
  });
  const [consumedLoading, setConsumedLoading] = useState(false);

  const getLocalDate = () => {
    const today = new Date();
    return new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  };

  const normalizeMealType = (mealType: string | null) =>
    (mealType ?? '').trim().toLowerCase();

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

  const loadCalorieTarget = useCallback(async () => {
    if (!session?.user.id) {
      setCalorieTarget(null);
      setTargetLoading(false);
      return;
    }

    setTargetLoading(true);

    const { data, error } = await supabase
      .from('users')
      .select('daily_calorie_target')
      .eq('id', session.user.id)
      .limit(1)
      .maybeSingle();

    if (error) {
      setCalorieTarget(null);
    } else {
      setCalorieTarget(data?.daily_calorie_target ?? null);
    }

    setTargetLoading(false);
  }, [session?.user.id]);

  const loadConsumedTotals = useCallback(
    async (mealIds: string[]) => {
      if (!mealIds.length) {
        setConsumedCalories(0);
        setConsumedMacros({ protein: 0, carbs: 0, fats: 0 });
        setConsumedLoading(false);
        return;
      }

      setConsumedLoading(true);

      const { data, error } = await supabase
        .from('meal_items')
        .select('quantity, calories, protein, carbs, fats, meal_id')
        .in('meal_id', mealIds);

      if (error) {
        setConsumedCalories(0);
        setConsumedMacros({ protein: 0, carbs: 0, fats: 0 });
      } else {
        const totals = (data ?? []).reduce(
          (sum, item) => {
            const quantity = Number(item.quantity) || 0;
            const factor = quantity / 100;

            return {
              calories: sum.calories + factor * (Number(item.calories) || 0),
              protein: sum.protein + factor * (Number(item.protein) || 0),
              carbs: sum.carbs + factor * (Number(item.carbs) || 0),
              fats: sum.fats + factor * (Number(item.fats) || 0),
            };
          },
          { calories: 0, protein: 0, carbs: 0, fats: 0 }
        );

        setConsumedCalories(totals.calories);
        setConsumedMacros({
          protein: totals.protein,
          carbs: totals.carbs,
          fats: totals.fats,
        });
      }

      setConsumedLoading(false);
    },
    []
  );

  const loadMeals = useCallback(async () => {
    if (!session?.user.id) {
      setMeals([]);
      setMealsError(null);
      setConsumedCalories(0);
      setConsumedMacros({ protein: 0, carbs: 0, fats: 0 });
      return;
    }

    setMealsLoading(true);
    setMealsError(null);

    const localDate = getLocalDate();

    const { data, error } = await supabase
      .from('meals')
      .select('id, meal_type, date, created_at')
      .eq('user_id', session.user.id)
      .eq('date', localDate)
      .order('created_at', { ascending: true });

    if (error) {
      setMeals([]);
      setMealsError(error.message);
      setConsumedCalories(0);
      setConsumedMacros({ protein: 0, carbs: 0, fats: 0 });
    } else {
      const rows = data ?? [];
      setMeals(rows);
      await loadConsumedTotals(rows.map((row) => row.id));
    }

    setMealsLoading(false);
  }, [loadConsumedTotals, session?.user.id]);

  useFocusEffect(
    useCallback(() => {
      loadCalorieTarget();
      loadMeals();
    }, [loadCalorieTarget, loadMeals])
  );

  useEffect(() => {
    loadCalorieTarget();
    loadMeals();
  }, [loadCalorieTarget, loadMeals]);

  const formatMealType = (mealType: string | null) => {
    if (!mealType) {
      return 'Meal';
    }

    return mealType
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const formatMealStatus = (meal?: Meal) => {
    if (!meal) {
      return 'Not Logged';
    }

    if (!meal.created_at) {
      return 'Logged';
    }

    const createdAt = new Date(meal.created_at);
    if (Number.isNaN(createdAt.getTime())) {
      return 'Logged';
    }

    return createdAt.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const handleAuth = async () => {
    if (!email || !password) {
      return;
    }

    setLoading(true);
    setAuthError(null);

    const action =
      authMode === 'sign-in'
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });

    const { data, error } = await action;

    if (error) {
      setAuthError(error.message);
    } else if (data?.user) {
      await supabase.from('users').upsert(
        {
          id: data.user.id,
          email: data.user.email ?? null,
        },
        { onConflict: 'id' }
      );
    }

    setLoading(false);
  };

  const handleSignOut = async () => {
    setLoading(true);
    setAuthError(null);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
    }

    setLoading(false);
  };

  const handleAddMeal = async (mealType: string, existingMeal?: Meal) => {
    if (!session?.user.id) {
      return;
    }

    setMealAction(mealType);
    setMealsError(null);

    let meal = existingMeal;

    if (!meal) {
      const localDate = getLocalDate();
      const { data, error } = await supabase
        .from('meals')
        .insert({
          user_id: session.user.id,
          meal_type: mealType,
          date: localDate,
        })
        .select('id, meal_type, date, created_at')
        .single();

      if (error) {
        setMealsError(error.message);
        setMealAction(null);
        return;
      }

      if (data) {
        meal = data;
        setMeals((prev) => [...prev, data]);
      }
    }

    if (meal) {
      router.push({
        pathname: '/meal-log',
        params: { mealId: meal.id, mealType },
      });
    }

    setMealAction(null);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <Header onAvatarPress={() => router.push('/dashboard')} />

      <View style={styles.authCard}>
        {session ? (
          <>
            <Text style={styles.authTitle}>Signed in</Text>
            <Text style={styles.authSubtitle}>{session.user.email}</Text>
            {authError ? <Text style={styles.authError}>{authError}</Text> : null}
            <Pressable
              style={({ pressed }) => [
                styles.authButton,
                pressed && styles.authButtonPressed,
              ]}
              onPress={handleSignOut}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.authButtonText}>Sign out</Text>
              )}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.authTitle}>
              {authMode === 'sign-in' ? 'Sign in' : 'Create account'}
            </Text>
            <TextInput
              style={styles.authInput}
              placeholder="Email"
              placeholderTextColor="#8F8F8F"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.authInput}
              placeholder="Password"
              placeholderTextColor="#8F8F8F"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {authError ? <Text style={styles.authError}>{authError}</Text> : null}
            <Pressable
              style={({ pressed }) => [
                styles.authButton,
                (!email || !password || loading) && styles.authButtonDisabled,
                pressed && styles.authButtonPressed,
              ]}
              onPress={handleAuth}
              disabled={!email || !password || loading}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.authButtonText}>
                  {authMode === 'sign-in' ? 'Sign in' : 'Sign up'}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() =>
                setAuthMode(authMode === 'sign-in' ? 'sign-up' : 'sign-in')
              }>
              <Text style={styles.authLink}>
                {authMode === 'sign-in'
                  ? 'New here? Create an account'
                  : 'Already have an account? Sign in'}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <Text style={styles.section}>Calories</Text>
      <CalorieCard
        targetCalories={calorieTarget}
        remainingCalories={
          calorieTarget !== null
            ? Math.max(0, Math.round(calorieTarget - consumedCalories))
            : null
        }
        loading={targetLoading || consumedLoading}
      />
      <MacroSummary
        protein={consumedMacros.protein}
        carbs={consumedMacros.carbs}
        fats={consumedMacros.fats}
        loading={consumedLoading}
      />

      <View style={styles.mealsHeader}>
        <Text style={styles.section}>Today's Meals</Text>
      </View>
      {!session ? (
        <Text style={styles.mealsEmpty}>Sign in to see today&apos;s meals.</Text>
      ) : (
        <>
          {mealsError ? <Text style={styles.mealsError}>{mealsError}</Text> : null}
          {mealsLoading ? (
            <ActivityIndicator color="#1A1A1A" style={styles.mealsSpinner} />
          ) : null}
          {MEAL_TYPES.map((mealType) => {
            const meal = meals.find(
              (item) => normalizeMealType(item.meal_type) === mealType
            );
            const isLogged = Boolean(meal);

            return (
              <MealCard
                key={mealType}
                title={formatMealType(mealType)}
                status={formatMealStatus(meal)}
                actionLabel={isLogged ? 'View' : 'Add'}
                actionDisabled={mealsLoading}
                loading={mealAction === mealType}
                onPressAction={() => handleAddMeal(mealType, meal)}
              />
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F4F2EF',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E6E1DA',
  },
  authTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  authSubtitle: {
    fontSize: 14,
    color: '#4A4A4A',
    marginBottom: 12,
  },
  authInput: {
    borderWidth: 1,
    borderColor: '#D9D2C7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1A1A1A',
    marginBottom: 10,
    backgroundColor: '#FAFAF9',
  },
  authButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  authButtonDisabled: {
    opacity: 0.6,
  },
  authButtonPressed: {
    opacity: 0.85,
  },
  authButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  authError: {
    color: '#B42318',
    marginBottom: 10,
    fontSize: 13,
  },
  authLink: {
    color: '#2B2B2B',
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  section: {
    fontSize: 18,
    fontWeight: '600',
    marginVertical: 10,
    color: '#1A1A1A',
  },
  mealsHeader: {
    marginTop: 6,
  },
  mealsEmpty: {
    fontSize: 14,
    color: '#5A5A5A',
    marginTop: 6,
  },
  mealsError: {
    fontSize: 13,
    color: '#B42318',
    marginTop: 6,
  },
  mealsSpinner: {
    marginTop: 10,
  },
});