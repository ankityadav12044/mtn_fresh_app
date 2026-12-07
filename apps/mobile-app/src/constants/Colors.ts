const tintColorLight = '#065F46'; // Luxury Deep Dark Green
const tintColorDark = '#10B981';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    card: '#f8f9fa',
    border: '#e9ecef',
    primary: '#065F46', // Deep Forest/Dark Green
    primaryDark: '#064E3B', // Darkest Forest
    primaryLight: '#047857',
    primaryBg: '#F0FDF4', // Soft Sage/Mint tint
    primaryBorder: '#A7F3D0',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    card: '#202425',
    border: '#313538',
    primary: '#10B981',
    primaryDark: '#059669',
    primaryLight: '#34D399',
    primaryBg: '#064E3B',
    primaryBorder: '#065F46',
  },
};

export type ThemeColors = typeof Colors.light;
