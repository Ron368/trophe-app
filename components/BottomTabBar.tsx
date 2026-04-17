import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type TabKey = 'index' | 'dashboard' | 'contra-balance' | 'nutrition' | 'recipes';

type TabConfig = {
  label: string;
  icon: IconName;
  iconActive?: IconName;
  isCenter?: boolean;
};

const TAB_CONFIG: Record<TabKey, TabConfig> = {
  index: {
    label: 'Home',
    icon: 'home-outline',
    iconActive: 'home',
  },
  dashboard: {
    label: 'Dashboard',
    icon: 'chart-bar',
  },
  'contra-balance': {
    label: 'Contra-balance',
    icon: 'scale-balance',
    isCenter: true,
  },
  nutrition: {
    label: 'Nutrition',
    icon: 'fruit-cherries',
  },
  recipes: {
    label: 'Recipes',
    icon: 'chef-hat',
  },
};

export default function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const config = TAB_CONFIG[route.name as TabKey];
          if (!config) {
            return null;
          }

          const isFocused = state.index === index;
          const iconName = isFocused && config.iconActive ? config.iconActive : config.icon;
          const iconColor = config.isCenter ? '#111111' : isFocused ? '#D48A53' : '#A7A7A7';
          const labelColor = config.isCenter ? '#A7A7A7' : isFocused ? '#D48A53' : '#A7A7A7';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[styles.item, config.isCenter && styles.centerItem]}>
              <View style={[styles.iconWrap, config.isCenter && styles.centerIconWrap]}>
                {config.isCenter ? <View style={styles.centerRing} /> : null}
                <MaterialCommunityIcons name={iconName} size={26} color={iconColor} />
              </View>
              <Text style={[styles.label, { color: labelColor }]}>{config.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: '#E7E1D9',
    backgroundColor: '#FFFFFF',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: 10,
    paddingHorizontal: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  centerItem: {
    marginTop: -6,
  },
  iconWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerRing: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: '#E6B2A2',
    borderTopColor: '#8FD1BF',
    borderLeftColor: '#8FD1BF',
  },
  label: {
    fontSize: 10,
    color: '#A7A7A7',
  },
});
