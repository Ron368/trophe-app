import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

const TOTAL_BARS = 22;
const START_ANGLE = -130;
const END_ANGLE = 130;
const RADIUS = 72;
type CalorieCardProps = {
  remainingCalories?: number | null;
  targetCalories?: number | null;
  loading?: boolean;
};

export default function CalorieCard({
  remainingCalories,
  targetCalories,
  loading = false,
}: CalorieCardProps) {
  const hasRemaining =
    typeof remainingCalories === 'number' && remainingCalories >= 0;
  const referenceCalories =
    typeof targetCalories === 'number' && targetCalories > 0
      ? targetCalories
      : remainingCalories ?? 0;
  const progress = referenceCalories
    ? Math.min(1, Math.max(0, (remainingCalories ?? 0) / referenceCalories))
    : 0;
  const activeBars = hasRemaining
    ? Math.min(TOTAL_BARS, Math.round(progress * TOTAL_BARS))
    : 0;
  const centerValue = hasRemaining ? String(remainingCalories) : '--';
  const centerLabel = hasRemaining ? 'Remaining' : 'Set a plan';

  return (
    <View style={styles.card}>
      <View style={styles.arcWrap}>
        {Array.from({ length: TOTAL_BARS }).map((_, index) => {
          const progress = index / (TOTAL_BARS - 1);
          const angle = START_ANGLE + (END_ANGLE - START_ANGLE) * progress;
          const isActive = index < activeBars;

          return (
            <View
              key={`bar-${index}`}
              style={[
                styles.arcBar,
                {
                  backgroundColor: isActive ? '#F2994A' : '#DADADA',
                  transform: [{ rotate: `${angle}deg` }, { translateY: -RADIUS }],
                },
              ]}
            />
          );
        })}

        <View style={styles.center}>
          <View style={styles.flameBadge}>
            {loading ? (
              <ActivityIndicator color="#F2994A" size="small" />
            ) : (
              <MaterialIcons name="whatshot" size={18} color="#F2994A" />
            )}
          </View>
          <Text style={styles.calories}>{centerValue}</Text>
          <Text style={styles.label}>{centerLabel}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    marginVertical: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  arcWrap: {
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcBar: {
    position: 'absolute',
    width: 8,
    height: 28,
    borderRadius: 6,
    left: '50%',
    top: '50%',
    marginLeft: -4,
    marginTop: -14,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flameBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0E5',
    borderWidth: 1,
    borderColor: '#F5D2BA',
    marginBottom: 6,
  },
  calories: {
    fontSize: 34,
    fontWeight: '700',
    color: '#111111',
  },
  label: {
    color: '#8A8A8A',
    fontSize: 13,
  },
});