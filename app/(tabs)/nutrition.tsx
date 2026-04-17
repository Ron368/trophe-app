import { StyleSheet, Text, View } from 'react-native';

export default function Nutrition() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Nutrition</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F2EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
});
