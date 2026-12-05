import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MUSCLE_LABEL, figureFor, howToOf, musclesOf, type Exercise } from '@open-workouts/shared';
import { MuscleFigures, useMuscleColors } from './bodymap';
import { ExerciseFigure } from './figure';
import { useStore } from './state';
import { useDialog } from './dialog';
import { Button, Card, H2, T, styles, useTheme } from './ui';

function Numbered({ items }: { items: string[] }) {
  const t = useTheme();
  return items.map((s, i) => (
    <View key={i} style={local.item}>
      <View style={[local.num, { backgroundColor: t.accentSoft }]}>
        <Text style={{ color: t.accentText, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
      </View>
      <T style={{ flex: 1 }}>{s}</T>
    </View>
  ));
}

export function HowToPanel({ ex }: { ex: Exercise }) {
  const t = useTheme();
  const store = useStore();
  const dialog = useDialog();
  const howTo = howToOf(ex.id);
  const work = musclesOf(ex);
  const colors = useMuscleColors();
  const custom = !ex.id.startsWith('builtin:');

  const editInstructions = async () => {
    const v = await dialog.prompt({
      title: 'Instructions',
      message: `How to do ${ex.name}: setup, movement and cues.`,
      defaultValue: ex.instructions ?? '',
      multiline: true,
      allowEmpty: true,
      confirmText: 'Save',
    });
    if (v != null) store.update('exercises', ex.id, { instructions: v.trim() || null });
  };

  return (
    <>
      {figureFor(ex) && (
        <Card>
          <ExerciseFigure ex={ex} />
        </Card>
      )}
      <Card>
        <H2>Muscles worked</H2>
        {work.primary.length + work.secondary.length === 0 ? (
          <T muted>Mostly conditioning; no single muscle group.</T>
        ) : (
          <>
            <MuscleFigures primary={work.primary} secondary={work.secondary} height={150} />
            <View style={{ marginTop: 10, gap: 4 }}>
              {(
                [
                  ['Main', work.primary, colors.strong],
                  ['Also', work.secondary, colors.light],
                ] as const
              )
                .filter(([, m]) => m.length > 0)
                .map(([k, m, c]) => (
                  <View key={k} style={[styles.row, { gap: 8 }]}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
                    <T small muted style={{ width: 36 }}>
                      {k}
                    </T>
                    <T small style={{ flex: 1 }}>
                      {m.map((x) => MUSCLE_LABEL[x]).join(', ')}
                    </T>
                  </View>
                ))}
            </View>
          </>
        )}
      </Card>
      {howTo ? (
        <>
          <Card>
            <H2>Steps</H2>
            <Numbered items={howTo.steps} />
          </Card>
          <Card>
            <H2>Form tips</H2>
            {howTo.tips.map((s, i) => (
              <View key={i} style={local.item}>
                <Ionicons name="checkmark-circle" size={18} color={t.accentText} style={{ marginTop: 1 }} />
                <T style={{ flex: 1 }}>{s}</T>
              </View>
            ))}
          </Card>
        </>
      ) : (
        <Card>
          <View style={styles.rowBetween}>
            <H2>Instructions</H2>
            {custom && <Button small variant="ghost" icon="create-outline" title={ex.instructions ? 'Edit' : 'Add'} onPress={editInstructions} />}
          </View>
          {ex.instructions ? <T>{ex.instructions}</T> : <T muted>{custom ? 'Add your own setup notes and form cues for this exercise.' : 'No instructions yet.'}</T>}
        </Card>
      )}
    </>
  );
}

const local = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 5 },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
});
