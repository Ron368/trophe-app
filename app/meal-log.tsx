import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';

type MealItem = {
  id: string;
  food_name: string | null;
  quantity: number | null;
  unit: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  sugar: number | null;
  sodium: number | null;
};

type SearchResult = {
  fdcId: number;
  description: string;
  dataType?: string;
  brandOwner?: string | null;
};

const DEFAULT_FOODS = [
  'Egg',
  'White rice',
  'Chicken',
  'Pork',
  'Fish',
  'Beef',
];

const DEFAULT_SODIUM_LIMIT = 1500;
const DEFAULT_SUGAR_LIMIT = 25;

const MEAL_LIMIT_SHARE: Record<string, number> = {
  breakfast: 0.33,
  lunch: 0.34,
  dinner: 0.33,
};

const CONTRA_BALANCE_SUGGESTIONS = {
  sodium: [
    { title: 'Banana', note: 'Potassium-rich option.' },
    { title: 'Sweet potato', note: 'Balanced, potassium-friendly food.' },
    { title: 'Leafy greens', note: 'Low sodium and nutrient dense.' },
  ],
  sugar: [
    { title: 'Greek yogurt', note: 'Protein-forward, low added sugar.' },
    { title: 'Nuts', note: 'Healthy fats with minimal sugar.' },
    { title: 'Eggs', note: 'Low sugar, high protein.' },
  ],
};

const parseNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toTotal = (quantity: number, per100: number) => (quantity / 100) * per100;

export default function MealLog() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mealId?: string; mealType?: string }>();
  const mealId = params.mealId ?? '';
  const mealType = params.mealType ?? '';

  const [grams, setGrams] = useState('100');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [items, setItems] = useState<MealItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFats, setCustomFats] = useState('');
  const [customSugar, setCustomSugar] = useState('');
  const [customSodium, setCustomSodium] = useState('');
  const [dailyLimits, setDailyLimits] = useState({
    sodium: DEFAULT_SODIUM_LIMIT,
    sugar: DEFAULT_SUGAR_LIMIT,
  });
  const [limitsLoading, setLimitsLoading] = useState(false);
  const [showContraBalance, setShowContraBalance] = useState(false);
  const [dismissedTrigger, setDismissedTrigger] = useState<string | null>(null);
  const kaleidoAnim = useState(() => new Animated.Value(0))[0];

  const quantity = useMemo(() => parseNumber(grams), [grams]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeout = setTimeout(() => setNotice(null), 2200);
    return () => clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!showContraBalance) {
      return;
    }

    kaleidoAnim.setValue(0);
    const animation = Animated.loop(
      Animated.timing(kaleidoAnim, {
        toValue: 1,
        duration: 5200,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    );

    animation.start();
    return () => animation.stop();
  }, [kaleidoAnim, showContraBalance]);

  const totalCalories = useMemo(() => {
    return items.reduce((sum, item) => {
      const qty = item.quantity ?? 0;
      const per100 = item.calories ?? 0;
      return sum + toTotal(qty, per100);
    }, 0);
  }, [items]);

  const nutrientTotals = useMemo(() => {
    return items.reduce(
      (sum, item) => {
        const qty = item.quantity ?? 0;

        return {
          protein: sum.protein + toTotal(qty, item.protein ?? 0),
          carbs: sum.carbs + toTotal(qty, item.carbs ?? 0),
          fats: sum.fats + toTotal(qty, item.fats ?? 0),
          sugar: sum.sugar + toTotal(qty, item.sugar ?? 0),
          sodium: sum.sodium + toTotal(qty, item.sodium ?? 0),
        };
      },
      { protein: 0, carbs: 0, fats: 0, sugar: 0, sodium: 0 }
    );
  }, [items]);

  const mealShare = useMemo(() => {
    const key = mealType.trim().toLowerCase();
    return MEAL_LIMIT_SHARE[key] ?? 1 / 3;
  }, [mealType]);

  const perMealLimits = useMemo(() => {
    return {
      sodium: dailyLimits.sodium * mealShare,
      sugar: dailyLimits.sugar * mealShare,
    };
  }, [dailyLimits, mealShare]);

  const contraBalanceState = useMemo(() => {
    return {
      sodiumHigh: nutrientTotals.sodium > perMealLimits.sodium,
      sugarHigh: nutrientTotals.sugar > perMealLimits.sugar,
    };
  }, [nutrientTotals, perMealLimits]);

  const currentTriggerKey = useMemo(() => {
    if (!contraBalanceState.sodiumHigh && !contraBalanceState.sugarHigh) {
      return null;
    }

    return [
      contraBalanceState.sodiumHigh ? 's1' : 's0',
      contraBalanceState.sugarHigh ? 'g1' : 'g0',
      Math.round(nutrientTotals.sodium),
      Math.round(nutrientTotals.sugar),
    ].join('-');
  }, [contraBalanceState, nutrientTotals]);

  const kaleidoColor = useMemo(
    () =>
      kaleidoAnim.interpolate({
        inputRange: [0, 0.25, 0.5, 0.75, 1],
        outputRange: ['#00C2FF', '#7CFFB2', '#FFB86B', '#FF5DA2', '#00C2FF'],
      }),
    [kaleidoAnim]
  );

  const kaleidoColorAlt = useMemo(
    () =>
      kaleidoAnim.interpolate({
        inputRange: [0, 0.33, 0.66, 1],
        outputRange: ['#8B5CF6', '#22D3EE', '#F97316', '#8B5CF6'],
      }),
    [kaleidoAnim]
  );

  const kaleidoColorGlow = useMemo(
    () =>
      kaleidoAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: ['#F9A8D4', '#C084FC', '#F9A8D4'],
      }),
    [kaleidoAnim]
  );

  const kaleidoPulse = useMemo(
    () =>
      kaleidoAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.5, 1, 0.5],
      }),
    [kaleidoAnim]
  );

  const loadItems = useCallback(async () => {
    if (!mealId) {
      return;
    }

    setLoadingItems(true);
    const { data, error: loadError } = await supabase
      .from('meal_items')
      .select(
        'id, food_name, quantity, unit, calories, protein, carbs, fats, sugar, sodium'
      )
      .eq('meal_id', mealId);

    if (loadError) {
      setError(loadError.message);
      setItems([]);
    } else {
      setItems((data ?? []) as MealItem[]);
    }

    setLoadingItems(false);
  }, [mealId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const loadLimits = useCallback(async () => {
    setLimitsLoading(true);

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;

    if (!userId) {
      setDailyLimits({
        sodium: DEFAULT_SODIUM_LIMIT,
        sugar: DEFAULT_SUGAR_LIMIT,
      });
      setLimitsLoading(false);
      return;
    }

    const { data, error: limitsError } = await supabase
      .from('users')
      .select('sodium_limit, sugar_limit')
      .eq('id', userId)
      .limit(1)
      .maybeSingle();

    if (limitsError) {
      setDailyLimits({
        sodium: DEFAULT_SODIUM_LIMIT,
        sugar: DEFAULT_SUGAR_LIMIT,
      });
    } else {
      setDailyLimits({
        sodium: data?.sodium_limit ?? DEFAULT_SODIUM_LIMIT,
        sugar: data?.sugar_limit ?? DEFAULT_SUGAR_LIMIT,
      });
    }

    setLimitsLoading(false);
  }, []);

  useEffect(() => {
    loadLimits();
  }, [loadLimits]);

  useEffect(() => {
    if (loadingItems || limitsLoading) {
      return;
    }

    if (!currentTriggerKey) {
      setShowContraBalance(false);
      setDismissedTrigger(null);
      return;
    }

    if (dismissedTrigger === currentTriggerKey) {
      return;
    }

    setShowContraBalance(true);
  }, [currentTriggerKey, dismissedTrigger, limitsLoading, loadingItems]);

  const handleFunctionError = async (err: unknown, fallback: string) => {
    if (err instanceof FunctionsHttpError) {
      try {
        const payload = await err.context.json();
        setError(payload?.error ?? JSON.stringify(payload));
      } catch {
        setError(fallback);
      }
      return;
    }

    if (err instanceof Error) {
      setError(err.message);
    } else {
      setError(fallback);
    }
  };

  const getAuthHeaders = async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;

    if (!token) {
      setError('Sign in to use food search.');
      return null;
    }

    return { Authorization: `Bearer ${token}` };
  };

  const handleSearch = async () => {
    const query = searchQuery.trim();
    if (!query) {
      setError('Enter a food to search.');
      return;
    }

    setError(null);
    setLoadingSearch(true);

    const authHeaders = await getAuthHeaders();
    if (!authHeaders) {
      setLoadingSearch(false);
      return;
    }

    const { data, error: searchError } = await supabase.functions.invoke('food-search', {
      body: { action: 'search', query },
      headers: authHeaders,
    });

    if (searchError) {
      await handleFunctionError(searchError, 'Food search failed.');
      setSearchResults([]);
    } else {
      setSearchResults((data?.results ?? []) as SearchResult[]);
    }

    setLoadingSearch(false);
  };

  const addMealItem = async (payload: {
    foodName: string;
    nutrients: {
      calories: number;
      protein: number;
      carbs: number;
      fats: number;
      sugar: number;
      sodium: number;
      fat?: number;
    };
  }) => {
    if (!mealId) {
      setError('Missing meal id.');
      return;
    }

    if (!quantity || quantity <= 0) {
      setError('Enter a valid gram amount.');
      return;
    }

    setError(null);

    const normalized = {
      calories: Number(payload.nutrients.calories) || 0,
      protein: Number(payload.nutrients.protein) || 0,
      carbs: Number(payload.nutrients.carbs) || 0,
      fats:
        Number(payload.nutrients.fats) || Number(payload.nutrients.fat) || 0,
      sugar: Number(payload.nutrients.sugar) || 0,
      sodium: Number(payload.nutrients.sodium) || 0,
    };

    const { error: insertError } = await supabase.from('meal_items').insert({
      meal_id: mealId,
      food_name: payload.foodName,
      quantity,
      unit: 'g',
      calories: normalized.calories,
      protein: normalized.protein,
      carbs: normalized.carbs,
      fats: normalized.fats,
      sugar: normalized.sugar,
      sodium: normalized.sodium,
    });

    if (insertError) {
      setError(insertError.message);
      return;
    }

    await loadItems();
    setNotice(`Added ${payload.foodName}`);
  };

  const handleAddFromSearch = async (food: SearchResult) => {
    if (!food?.fdcId) {
      return;
    }

    setAddingKey(`fdc-${food.fdcId}`);
    setError(null);

    const authHeaders = await getAuthHeaders();
    if (!authHeaders) {
      setAddingKey(null);
      return;
    }

    const { data, error: detailError } = await supabase.functions.invoke('food-search', {
      body: { action: 'details', fdcId: food.fdcId },
      headers: authHeaders,
    });

    if (detailError) {
      await handleFunctionError(detailError, 'Food lookup failed.');
      setAddingKey(null);
      return;
    }

    if (!data?.nutrients || Number(data?.nutrients?.calories) <= 0) {
      setError('No calorie data found for this food. Try another result.');
      setAddingKey(null);
      return;
    }

    await addMealItem({
      foodName: data?.description ?? food.description,
      nutrients: data?.nutrients ?? {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        sugar: 0,
        sodium: 0,
      },
    });

    setAddingKey(null);
  };

  const handleQuickAdd = async (foodName: string) => {
    setAddingKey(`quick-${foodName}`);
    setSearchQuery(foodName);

    const authHeaders = await getAuthHeaders();
    if (!authHeaders) {
      setAddingKey(null);
      return;
    }

    const { data, error: searchError } = await supabase.functions.invoke('food-search', {
      body: { action: 'search', query: foodName },
      headers: authHeaders,
    });

    if (searchError) {
      await handleFunctionError(searchError, 'Food search failed.');
      setAddingKey(null);
      return;
    }

    const firstResult = (data?.results ?? [])[0] as SearchResult | undefined;
    if (!firstResult) {
      setError('No USDA match found.');
      setAddingKey(null);
      return;
    }

    await handleAddFromSearch(firstResult);
    setAddingKey(null);
  };

  const handleAddCustom = async () => {
    const name = customName.trim();
    if (!name) {
      setError('Custom food name is required.');
      return;
    }

    const calories = parseNumber(customCalories);
    const protein = parseNumber(customProtein);
    const carbs = parseNumber(customCarbs);
    const fats = parseNumber(customFats);
    const sugar = parseNumber(customSugar);
    const sodium = parseNumber(customSodium);

    if (
      calories === null ||
      protein === null ||
      carbs === null ||
      fats === null ||
      sugar === null ||
      sodium === null
    ) {
      setError('Enter nutrient values per 100g.');
      return;
    }

    await addMealItem({
      foodName: name,
      nutrients: { calories, protein, carbs, fats, sugar, sodium },
    });
  };

  const handleRemoveItem = async (itemId: string) => {
    setRemovingId(itemId);
    setError(null);

    const { error: removeError } = await supabase
      .from('meal_items')
      .delete()
      .eq('id', itemId);

    if (removeError) {
      setError(removeError.message);
      setRemovingId(null);
      return;
    }

    setItems((prev) => prev.filter((item) => item.id !== itemId));
    setRemovingId(null);
  };

  const handleDismissContraBalance = () => {
    if (currentTriggerKey) {
      setDismissedTrigger(currentTriggerKey);
    }
    setShowContraBalance(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          onPress={() => router.back()}>
          <MaterialIcons name="chevron-left" size={22} color="#1A1A1A" />
        </Pressable>
        <View>
          <Text style={styles.topLabel}>Log Meal</Text>
          {mealType ? <Text style={styles.subLabel}>{mealType}</Text> : null}
        </View>
        <View style={styles.circleButtonPlaceholder} />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Portion size</Text>
        <Text style={styles.sectionSubtitle}>All nutrients are per 100g.</Text>
        <View style={styles.gramsRow}>
          <TextInput
            style={styles.gramsInput}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
            placeholder="100"
            placeholderTextColor="#9A9A9A"
          />
          <Text style={styles.gramsLabel}>grams</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Common food selections</Text>
        <View style={styles.chipGrid}>
          {DEFAULT_FOODS.map((food) => (
            <Pressable
              key={food}
              style={({ pressed }) => [
                styles.foodChip,
                pressed && styles.pressed,
              ]}
              onPress={() => handleQuickAdd(food)}
              disabled={addingKey === `quick-${food}`}>
              <Text style={styles.foodChipText}>{food}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Search USDA</Text>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search food"
            placeholderTextColor="#9A9A9A"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <Pressable
            style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
            onPress={handleSearch}
            disabled={loadingSearch}>
            {loadingSearch ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.searchButtonText}>Search</Text>
            )}
          </Pressable>
        </View>
        {searchResults.length > 0 ? (
          <View style={styles.searchResults}>
            {searchResults.map((result) => (
              <View key={result.fdcId} style={styles.resultRow}>
                <View style={styles.resultTextWrap}>
                  <Text style={styles.resultTitle}>{result.description}</Text>
                  {result.brandOwner ? (
                    <Text style={styles.resultMeta}>{result.brandOwner}</Text>
                  ) : null}
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.resultButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => handleAddFromSearch(result)}
                  disabled={addingKey === `fdc-${result.fdcId}`}>
                  {addingKey === `fdc-${result.fdcId}` ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.resultButtonText}>Add</Text>
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Custom food (per 100g)</Text>
        <TextInput
          style={styles.customInput}
          value={customName}
          onChangeText={setCustomName}
          placeholder="Food name"
          placeholderTextColor="#9A9A9A"
        />
        <View style={styles.customGrid}>
          <TextInput
            style={styles.customInput}
            value={customCalories}
            onChangeText={setCustomCalories}
            placeholder="Calories"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.customInput}
            value={customProtein}
            onChangeText={setCustomProtein}
            placeholder="Protein (g)"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.customInput}
            value={customCarbs}
            onChangeText={setCustomCarbs}
            placeholder="Carbs (g)"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.customInput}
            value={customFats}
            onChangeText={setCustomFats}
            placeholder="Fats (g)"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.customInput}
            value={customSugar}
            onChangeText={setCustomSugar}
            placeholder="Sugar (g)"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.customInput}
            value={customSodium}
            onChangeText={setCustomSodium}
            placeholder="Sodium (mg)"
            placeholderTextColor="#9A9A9A"
            keyboardType="numeric"
          />
        </View>
        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          onPress={handleAddCustom}
          disabled={addingKey === 'custom'}>
          <Text style={styles.primaryButtonText}>Add custom food</Text>
        </Pressable>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Nutrients summary</Text>
        {loadingItems ? (
          <ActivityIndicator color="#1A1A1A" />
        ) : (
          <View style={styles.nutrientGrid}>
            {[
              {
                label: 'Protein',
                value: `${Math.round(nutrientTotals.protein)} g`,
              },
              { label: 'Carbs', value: `${Math.round(nutrientTotals.carbs)} g` },
              { label: 'Fats', value: `${Math.round(nutrientTotals.fats)} g` },
              { label: 'Sugar', value: `${Math.round(nutrientTotals.sugar)} g` },
              { label: 'Sodium', value: `${Math.round(nutrientTotals.sodium)} mg` },
            ].map((item) => (
              <View key={item.label} style={styles.nutrientItem}>
                <Text style={styles.nutrientLabel}>{item.label}</Text>
                <Text style={styles.nutrientValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <Modal
        visible={showContraBalance}
        transparent
        animationType="fade"
        onRequestClose={handleDismissContraBalance}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.kaleidoFrame,
                {
                  borderColor: kaleidoColor,
                  opacity: kaleidoPulse,
                  shadowColor: kaleidoColorGlow,
                },
              ]}
            />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Contra-balance tips</Text>
              <Pressable
                style={({ pressed }) => [
                  styles.modalClose,
                  pressed && styles.pressed,
                ]}
                onPress={handleDismissContraBalance}>
                <MaterialIcons name="close" size={18} color="#1A1A1A" />
              </Pressable>
            </View>
            <Text style={styles.modalSubtitle}>
              You have gone past your meal limit for
              {contraBalanceState.sodiumHigh && contraBalanceState.sugarHigh
                ? ' sodium and sugar.'
                : contraBalanceState.sodiumHigh
                  ? ' sodium.'
                  : ' sugar.'}
            </Text>

            {contraBalanceState.sodiumHigh ? (
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Sodium counterbalance</Text>
                {CONTRA_BALANCE_SUGGESTIONS.sodium.map((item) => (
                  <View key={item.title} style={styles.modalSuggestionRow}>
                    <Text style={styles.modalSuggestionTitle}>{item.title}</Text>
                    <Text style={styles.modalSuggestionNote}>{item.note}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {contraBalanceState.sugarHigh ? (
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Sugar counterbalance</Text>
                {CONTRA_BALANCE_SUGGESTIONS.sugar.map((item) => (
                  <View key={item.title} style={styles.modalSuggestionRow}>
                    <Text style={styles.modalSuggestionTitle}>{item.title}</Text>
                    <Text style={styles.modalSuggestionNote}>{item.note}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.modalPrimary,
                pressed && styles.pressed,
              ]}
              onPress={handleDismissContraBalance}>
              <Text style={styles.modalPrimaryText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Logged items</Text>
        {loadingItems ? (
          <ActivityIndicator color="#1A1A1A" />
        ) : items.length === 0 ? (
          <Text style={styles.emptyText}>No items logged yet.</Text>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View>
                <Text style={styles.itemTitle}>{item.food_name ?? 'Food'}</Text>
                <Text style={styles.itemMeta}>
                  {item.quantity ?? 0}{item.unit ?? 'g'}
                </Text>
              </View>
              <View style={styles.itemActions}>
                <Text style={styles.itemCalories}>
                  {item.calories === null
                    ? '--'
                    : `${Math.round(
                        toTotal(item.quantity ?? 0, item.calories ?? 0)
                      )} kcal`}
                </Text>
                <Pressable
                  style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
                  onPress={() => handleRemoveItem(item.id)}
                  disabled={removingId === item.id}>
                  {removingId === item.id ? (
                    <ActivityIndicator color="#B42318" size="small" />
                  ) : (
                    <MaterialIcons name="delete" size={16} color="#B42318" />
                  )}
                </Pressable>
              </View>
            </View>
          ))
        )}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Meal calories</Text>
          <Text style={styles.totalValue}>{Math.round(totalCalories)} kcal</Text>
        </View>
      </View>

      {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  subLabel: {
    fontSize: 12,
    color: '#8A8A8A',
    marginTop: 2,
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
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#8A8A8A',
    marginBottom: 10,
  },
  gramsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gramsInput: {
    borderWidth: 1,
    borderColor: '#EFE7DD',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#1A1A1A',
    minWidth: 90,
    backgroundColor: '#F7F3EE',
  },
  gramsLabel: {
    fontSize: 14,
    color: '#6B4E3D',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  foodChip: {
    backgroundColor: '#F7F3EE',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  foodChipText: {
    fontSize: 12,
    color: '#6B4E3D',
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#1A1A1A',
    backgroundColor: '#F7F3EE',
  },
  searchButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  searchResults: {
    marginTop: 12,
    gap: 8,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#F7F3EE',
    borderRadius: 12,
    padding: 10,
  },
  resultTextWrap: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  resultMeta: {
    fontSize: 11,
    color: '#777777',
    marginTop: 2,
  },
  resultButton: {
    backgroundColor: '#D48A53',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  resultButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  customInput: {
    borderWidth: 1,
    borderColor: '#EFE7DD',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1A1A1A',
    backgroundColor: '#F7F3EE',
    marginBottom: 10,
  },
  customGrid: {
    gap: 8,
  },
  nutrientGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  nutrientItem: {
    width: '48%',
    backgroundColor: '#F7F3EE',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  nutrientLabel: {
    fontSize: 12,
    color: '#6B4E3D',
  },
  nutrientValue: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '600',
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    position: 'relative',
    overflow: 'visible',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  modalClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F7F3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6B4E3D',
    marginTop: 8,
    marginBottom: 12,
  },
  modalSection: {
    marginBottom: 12,
  },
  modalSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  modalSuggestionRow: {
    backgroundColor: '#F7F3EE',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  modalSuggestionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  modalSuggestionNote: {
    fontSize: 12,
    color: '#777777',
    marginTop: 2,
  },
  modalPrimary: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  kaleidoFrame: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 20,
    borderWidth: 2,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 12,
  },
  kaleidoEdge: {
    position: 'absolute',
    borderRadius: 999,
  },
  kaleidoEdgeHorizontal: {
    height: 3,
    width: 90,
  },
  kaleidoEdgeVertical: {
    width: 3,
    height: 90,
  },
  kaleidoTop: {
    top: -2,
    left: 30,
  },
  kaleidoBottom: {
    bottom: -2,
    right: 30,
  },
  kaleidoLeft: {
    left: -2,
    top: 36,
  },
  kaleidoRight: {
    right: -2,
    bottom: 36,
  },
  primaryButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EFE7DD',
  },
  itemTitle: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  itemMeta: {
    fontSize: 12,
    color: '#8A8A8A',
    marginTop: 2,
  },
  itemCalories: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FDECEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  totalLabel: {
    fontSize: 13,
    color: '#6B4E3D',
  },
  totalValue: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 13,
    color: '#8A8A8A',
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
    textAlign: 'center',
  },
  noticeText: {
    color: '#1A1A1A',
    fontSize: 13,
    textAlign: 'center',
  },
});
