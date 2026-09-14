import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GlancePanel, HoldContextMenu, HoldMenuProvider } from 'react-native-hold-context-menu';

const actionsFor = (label: string) => [
  { label: 'Edit', icon: { sfSymbol: 'square.and.pencil', fallback: <Text>✎</Text> }, onPress: () => console.log(`Edit ${label}`) },
  {
    label: 'Delete',
    icon: { sfSymbol: 'trash', fallback: <Text>🗑</Text> },
    destructive: true,
    onPress: () => console.log(`Delete ${label}`),
  },
];

export default function App() {
  return (
    <HoldMenuProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="auto" />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>react-native-hold-context-menu</Text>
          <Text style={styles.subtitle}>Long-press each row below.</Text>

          <Section title="Plain menu (default preview)">
            <HoldContextMenu actions={actionsFor('Todo')} onTap={() => console.log('open todo')}>
              <Row title="Buy groceries" subtitle="No custom preview — UIKit lifts this row itself." />
            </HoldContextMenu>
          </Section>

          <Section title="Custom preview">
            <HoldContextMenu
              actions={actionsFor('Card')}
              preview={<PreviewCard />}
              onTap={() => console.log('open card')}
            >
              <Row title="Project Alpha" subtitle="Peek shows a bigger custom card." />
            </HoldContextMenu>
          </Section>

          <Section title="Glance panel">
            <HoldContextMenu
              actions={actionsFor('Streak')}
              glance={
                <GlancePanel
                  header={<Text style={styles.glanceHeader}>🔥 12-day streak</Text>}
                  stats={[
                    { value: '12', label: 'days' },
                    { value: '840', label: 'points' },
                  ]}
                  body={<StubChart />}
                  caption="Last 30 days"
                />
              }
              onTap={() => console.log('open streak')}
            >
              <Row title="Morning run" subtitle="Peek shows a square glance panel." />
            </HoldContextMenu>
          </Section>
        </ScrollView>
      </SafeAreaView>
    </HoldMenuProvider>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowSubtitle}>{subtitle}</Text>
    </View>
  );
}

function PreviewCard() {
  return (
    <View style={styles.previewCard}>
      <Text style={styles.rowTitle}>Project Alpha</Text>
      <Text style={styles.rowSubtitle}>A lifted copy of the item, rendered bigger for the peek.</Text>
    </View>
  );
}

/** A stand-in for a real chart in the example — the package doesn't ship one. */
function StubChart() {
  const [bars] = useState(() => Array.from({ length: 12 }, () => 20 + Math.random() * 80));
  return (
    <View style={styles.chart}>
      {bars.map((h, i) => (
        <View key={i} style={[styles.chartBar, { height: `${h}%` }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F7FB' },
  content: { padding: 20, gap: 20 },
  title: { fontSize: 20, fontWeight: '700', color: '#161A2B' },
  subtitle: { fontSize: 14, color: '#6B7089', marginBottom: 8 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#6B7089', textTransform: 'uppercase', letterSpacing: 0.4 },
  row: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E3E6EF', padding: 16, gap: 4 },
  rowTitle: { fontSize: 16, fontWeight: '600', color: '#161A2B' },
  rowSubtitle: { fontSize: 13, color: '#6B7089' },
  previewCard: { padding: 20, gap: 6, backgroundColor: '#FFFFFF', borderRadius: 16 },
  glanceHeader: { fontSize: 16, fontWeight: '700', color: '#161A2B' },
  chart: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  chartBar: { flex: 1, backgroundColor: '#5B5FEF', borderRadius: 2, minHeight: 4 },
});
