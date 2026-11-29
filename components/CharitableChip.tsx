import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { GlassBadge } from '@/components/glass-surface';
import { Colors, monoGradients } from '@/constants/colors';

/** Green pill used on an offering a PlateMaker has set aside. */
export function CharitableChip() {
  return (
    <GlassBadge style={styles.chip} testID="charitable-chip">
      <Text style={styles.text}>Charitable</Text>
    </GlassBadge>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: monoGradients.green[0],
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
  },
  text: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
