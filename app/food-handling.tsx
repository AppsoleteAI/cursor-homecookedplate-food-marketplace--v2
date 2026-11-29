import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { AuthBackground, AuthBrand } from '@/components/auth/AuthChrome';
import { BackCircle } from '@/components/BackCircle';
import { AuthColors } from '@/constants/auth-palette';
import { FOOD_HANDLING_NOTICE, FOOD_HANDLING_SECTIONS, FOOD_HANDLING_SOURCES } from '@/lib/food-handling';
import { titleCase } from '@/lib/title-case';
import { GlassIconButton, GlassPressable } from '@/components/glass-surface';
import { IdleChrome } from '@/components/IdleChrome';
import { CHROME_CHIP_SIZE, CHROME_ICON_SIZE } from '@/lib/chrome-activity';
import { useLeaveScreen } from '@/hooks/use-leave-screen';

function openSource(url: string) {
  WebBrowser.openBrowserAsync(url).catch((error) => {
    console.error('[food-handling] Unable to open source', error);
  });
}

function sourceInset(width: number, inset: number) {
  if (width <= 0) return inset;
  return (inset + width * 0.05) / 1.1;
}

export default function FoodHandlingScreen() {
  const leave = useLeaveScreen('/(tabs)/profile');
  const [sourceWidth, setSourceWidth] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });
  const scrollToBottom = () => scrollRef.current?.scrollToEnd({ animated: true });

  return (
    <AuthBackground>
      <SafeAreaView style={styles.safe} testID="food-handling">
        <Stack.Screen options={{ title: 'Food Handling', headerShown: false }} />
        <View style={styles.topBar}>
          <BackCircle tone="honey" onPress={leave} testID="food-handling-back" />
        </View>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <AuthBrand toLanding />
          <Text style={styles.brand}>Food Handling</Text>
          <Text style={styles.audience}>Temperatures and hygiene for PlateMakers and PlateTakers</Text>

          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>How to Read the Numbers</Text>
            <Text style={styles.noticeBody}>{FOOD_HANDLING_NOTICE}</Text>
          </View>

          {FOOD_HANDLING_SECTIONS.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{titleCase(section.title)}</Text>
              {section.intro ? <Text style={styles.body}>{section.intro}</Text> : null}
              {section.blocks.map((block) => (
                <View key={block.title} style={styles.rule}>
                  <Text style={styles.ruleTitle}>{titleCase(block.title)}</Text>
                  {block.body ? <Text style={styles.body}>{block.body}</Text> : null}
                  {block.bullets.map((bullet) => (
                    <View key={bullet} style={styles.bulletRow}>
                      <Text style={styles.bulletMark}>•</Text>
                      <Text style={styles.bulletText}>{bullet}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sources</Text>
            <Text style={styles.body}>
              The pages below are the public summaries this guide is drawing from. HomeCookedPlate is not affiliated with them. A chart can be updated. Use the page itself when you need the current figure.
            </Text>
            {FOOD_HANDLING_SOURCES.map((source) => (
              <GlassPressable
                key={source.url}
                style={[
                  styles.source,
                  {
                    paddingLeft: sourceInset(sourceWidth, 22),
                    paddingRight: sourceInset(sourceWidth, 12),
                  },
                ]}
                onLayout={(event) => {
                  const next = event.nativeEvent.layout.width;
                  setSourceWidth((current) => (current === next ? current : next));
                }}
                onPress={() => openSource(source.url)}
                accessibilityRole="link"
                testID="food-handling-source"
              >
                <Text style={styles.sourceName}>{source.name}</Text>
                <Text style={styles.sourceDetail}>{source.detail}</Text>
                <Text style={styles.sourceUrl}>{source.url}</Text>
              </GlassPressable>
            ))}
          </View>
        </ScrollView>
        <IdleChrome overlay>
          <View style={styles.jumps} pointerEvents="box-none">
            <GlassIconButton
              onPress={scrollToTop}
              testID="food-handling-scroll-top"
              accessibilityLabel="Scroll to top"
              size={CHROME_CHIP_SIZE}
              maroon
            >
              <Ionicons name="chevron-up" size={CHROME_ICON_SIZE} color={AuthColors.gold} />
            </GlassIconButton>
            <GlassIconButton
              onPress={scrollToBottom}
              testID="food-handling-scroll-bottom"
              accessibilityLabel="Scroll to bottom"
              size={CHROME_CHIP_SIZE}
              maroon
            >
              <Ionicons name="chevron-down" size={CHROME_ICON_SIZE} color={AuthColors.gold} />
            </GlassIconButton>
          </View>
        </IdleChrome>
      </SafeAreaView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  topBar: { paddingHorizontal: 20, paddingTop: 20 },
  content: { paddingHorizontal: 20, paddingBottom: 108 },
  jumps: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    gap: 10,
  },
  brand: {
    color: AuthColors.ink,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 8,
    textShadowColor: 'rgba(70, 16, 0, 0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  audience: { color: AuthColors.ink, fontSize: 15, marginTop: 4, marginBottom: 14 },
  notice: {
    backgroundColor: AuthColors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },
  noticeTitle: { color: AuthColors.maroon, fontWeight: '700', fontSize: 16, marginBottom: 8 },
  noticeBody: { color: AuthColors.ink, lineHeight: 21 },
  section: {
    backgroundColor: '#FFFBF5',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  sectionTitle: { color: AuthColors.ink, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  body: { color: AuthColors.ink, lineHeight: 21, marginTop: 8 },
  rule: {
    backgroundColor: '#FFFBF5',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  ruleTitle: { color: AuthColors.ink, fontWeight: '700' },
  bulletRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  bulletMark: { color: AuthColors.ink, lineHeight: 21 },
  bulletText: { flex: 1, color: AuthColors.ink, lineHeight: 21 },
  source: {
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#E0D3BE',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  sourceName: { color: AuthColors.ink, fontWeight: '700' },
  sourceDetail: { color: AuthColors.ink, lineHeight: 20, marginTop: 4 },
  sourceUrl: { color: '#166534', marginTop: 6 },
});
