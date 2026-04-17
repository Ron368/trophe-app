import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type MealCardProps = {
  title: string;
  status: string;
  actionLabel?: string;
  actionDisabled?: boolean;
  loading?: boolean;
  onPressAction?: () => void;
};

export default function MealCard({
  title,
  status,
  actionLabel = 'Add',
  actionDisabled = false,
  loading = false,
  onPressAction,
}: MealCardProps) {
  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.status}>{status}</Text>
      </View>

      <TouchableOpacity
        style={[styles.button, actionDisabled && styles.buttonDisabled]}
        onPress={onPressAction}
        disabled={actionDisabled || !onPressAction || loading}>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>{actionLabel}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F7F3EE',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginVertical: 8,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFE7DD',
  },
  title: {
    fontWeight: '600',
    fontSize: 15,
    color: '#1A1A1A',
  },
  status: {
    color: '#8A8A8A',
    fontSize: 12,
    marginTop: 2,
  },
  button: {
    backgroundColor: '#D48A53',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});