import { ScrollView, StyleSheet, Text, View } from 'react-native';

const IMBALANCE_METRICS = [
  {
    label: 'Sodium',
    current: 980,
    limit: 520,
    unit: 'mg',
    hint: 'Lean into potassium-rich foods.',
    tone: '#B42318',
  },
  {
    label: 'Sugar',
    current: 22,
    limit: 10,
    unit: 'g',
    hint: 'Stabilize with protein and fiber.',
    tone: '#B54708',
  },
];

const FIX_IT_NOW = [
  {
    title: 'Banana',
    detail: 'Potassium-forward to counter sodium.',
    tags: ['Fast', 'Potassium'],
  },
  {
    title: 'Greek yogurt',
    detail: 'Protein + probiotics, low added sugar.',
    tags: ['Protein', 'Low sugar'],
  },
  {
    title: 'Cucumber + lemon',
    detail: 'Hydrating and light on sodium.',
    tags: ['Hydrate', 'Light'],
  },
];

const SMART_REPLACEMENTS = [
  {
    from: 'Salted chips',
    to: 'Air-popped popcorn',
    reason: 'Lower sodium, high volume.',
  },
  {
    from: 'Sweet milk tea',
    to: 'Unsweetened iced tea',
    reason: 'Cuts sugar without losing flavor.',
  },
  {
    from: 'Processed meat',
    to: 'Grilled chicken',
    reason: 'Less sodium, more protein.',
  },
];

const NEXT_MEAL_GUIDANCE = [
  'Aim for 1 fist of veggies and 1 palm of lean protein.',
  'Skip added sugars in drinks and desserts.',
  'Keep sodium under 600mg in the next meal.',
];

export default function ContraBalance() {
  const penalty = IMBALANCE_METRICS.reduce((sum, item) => {
    const ratio = item.limit > 0 ? item.current / item.limit : 1;
    return sum + Math.max(0, ratio - 1);
  }, 0);
  const balanceScore = Math.max(0, 1 - penalty * 0.35);
  const balanceLabel =
    balanceScore >= 0.75
      ? 'Stable'
      : balanceScore >= 0.45
        ? 'Needs balance'
        : 'Critical';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Contra-balance</Text>
        <Text style={styles.subtitle}>
          Catch sodium or sugar spikes and rebalance fast.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Current Imbalance Status</Text>
        {IMBALANCE_METRICS.map((item) => {
          const ratio = item.limit > 0 ? item.current / item.limit : 0;
          const clamped = Math.min(1, ratio);
          const overBy = Math.max(0, item.current - item.limit);

          return (
            <View key={item.label} style={styles.metricRow}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricLabel}>{item.label}</Text>
                <Text style={[styles.metricStatus, { color: item.tone }]}
                  >
                  {ratio > 1
                    ? `High by ${Math.round(overBy)}${item.unit}`
                    : 'Within target'}
                </Text>
              </View>
              <View style={styles.metricTrack}>
                <View
                  style={[
                    styles.metricFill,
                    {
                      width: `${Math.round(clamped * 100)}%`,
                      backgroundColor: item.tone,
                    },
                  ]}
                />
              </View>
              <View style={styles.metricFooter}>
                <Text style={styles.metricValue}>
                  {item.current}
                  {item.unit} / {item.limit}
                  {item.unit}
                </Text>
                <Text style={styles.metricHint}>{item.hint}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Balance Meter</Text>
        <View style={styles.meterRow}>
          <View style={styles.meterTrack}>
            <View
              style={[
                styles.meterFill,
                {
                  width: `${Math.round(balanceScore * 100)}%`,
                },
              ]}
            />
          </View>
          <View style={styles.meterMeta}>
            <Text style={styles.meterValue}>
              {Math.round(balanceScore * 100)}%
            </Text>
            <Text style={styles.meterLabel}>{balanceLabel}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fix It Now Suggestions</Text>
        {FIX_IT_NOW.map((item) => (
          <View key={item.title} style={styles.suggestionRow}>
            <View style={styles.suggestionText}>
              <Text style={styles.suggestionTitle}>{item.title}</Text>
              <Text style={styles.suggestionDetail}>{item.detail}</Text>
            </View>
            <View style={styles.tagRow}>
              {item.tags.map((tag) => (
                <Text key={tag} style={styles.tag}>
                  {tag}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Smart Replacement Suggestions</Text>
        {SMART_REPLACEMENTS.map((item) => (
          <View key={item.from} style={styles.replacementRow}>
            <View>
              <Text style={styles.replacementFrom}>{item.from}</Text>
              <Text style={styles.replacementTo}>{item.to}</Text>
            </View>
            <Text style={styles.replacementReason}>{item.reason}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Next Meal Guidance</Text>
        {NEXT_MEAL_GUIDANCE.map((item) => (
          <View key={item} style={styles.guidanceRow}>
            <View style={styles.bullet} />
            <Text style={styles.guidanceText}>{item}</Text>
          </View>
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
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B4E3D',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  metricRow: {
    gap: 8,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  metricStatus: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#F2E9DF',
    overflow: 'hidden',
  },
  metricFill: {
    height: '100%',
    borderRadius: 999,
  },
  metricFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  metricValue: {
    fontSize: 12,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  metricHint: {
    flex: 1,
    fontSize: 11,
    color: '#777777',
  },
  meterRow: {
    gap: 12,
  },
  meterTrack: {
    height: 12,
    borderRadius: 999,
    backgroundColor: '#F2E9DF',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#111111',
  },
  meterMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meterValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  meterLabel: {
    fontSize: 12,
    color: '#6B4E3D',
    fontWeight: '600',
  },
  suggestionRow: {
    backgroundColor: '#F7F3EE',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    gap: 10,
  },
  suggestionText: {
    gap: 4,
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  suggestionDetail: {
    fontSize: 12,
    color: '#6B4E3D',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    fontSize: 10,
    color: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7DCD1',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  replacementRow: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFE7DD',
    backgroundColor: '#F7F3EE',
    gap: 6,
  },
  replacementFrom: {
    fontSize: 12,
    color: '#777777',
    textDecorationLine: 'line-through',
  },
  replacementTo: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  replacementReason: {
    fontSize: 12,
    color: '#6B4E3D',
  },
  guidanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1A1A1A',
    marginTop: 6,
  },
  guidanceText: {
    flex: 1,
    fontSize: 12,
    color: '#6B4E3D',
  },
});
