import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { type ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

type MacroSummaryProps = {
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
  loading?: boolean;
};

const formatMacroValue = (value?: number | null, loading?: boolean) => {
  if (loading) {
    return '--';
  }

  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '0g';
  }

  return `${Math.max(0, Math.round(value))}g`;
};

export default function MacroSummary({
  protein,
  carbs,
  fats,
  loading = false,
}: MacroSummaryProps) {
  const items: Array<{
    label: string;
    value: string;
    color: string;
    icon: IconName;
  }> = [
    {
      label: 'Protein',
      value: formatMacroValue(protein, loading),
      color: '#D45C5C',
      icon: 'fitness-center',
    },
    {
      label: 'Carbs',
      value: formatMacroValue(carbs, loading),
      color: '#3B82F6',
      icon: 'restaurant',
    },
    {
      label: 'Fats',
      value: formatMacroValue(fats, loading),
      color: '#EAB308',
      icon: 'opacity',
    },
  ];

  return (
    <View style={styles.container}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <View style={[styles.iconBadge, { borderColor: item.color }]}>
            <MaterialIcons name={item.icon} size={16} color={item.color} />
          </View>
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: '#777777',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
});