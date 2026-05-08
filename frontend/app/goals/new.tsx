import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, FilterChips, Input, ScreenHeader } from '../../src/components/UI';
import { createGoal } from '../../src/db/queries';
import { format, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

type PeriodType = 'daily' | 'weekly' | 'monthly' | 'custom';

export default function NewGoal() {
  const t = useTheme();
  const router = useRouter();
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<PeriodType>('monthly');
  const [target, setTarget] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    const today = new Date();
    if (period === 'daily') {
      setStartDate(format(today, 'yyyy-MM-dd'));
      setEndDate(format(today, 'yyyy-MM-dd'));
    } else if (period === 'weekly') {
      setStartDate(format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
      setEndDate(format(endOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
    } else if (period === 'monthly') {
      setStartDate(format(startOfMonth(today), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(today), 'yyyy-MM-dd'));
    }
  }, [period]);

  const onSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Ingresa un título para la meta');
      return;
    }
    const tgt = parseFloat(target.replace(',', '.'));
    if (!isFinite(tgt) || tgt <= 0) {
      Alert.alert('Error', 'Monto objetivo inválido');
      return;
    }
    if (endDate < startDate) {
      Alert.alert('Error', 'La fecha de fin debe ser posterior a la de inicio');
      return;
    }
    setSaving(true);
    try {
      await createGoal({
        title: title.trim(),
        period_type: period,
        start_date: startDate,
        end_date: endDate,
        target_amount: tgt,
        active: 1,
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear la meta');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Nueva meta" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <Input
            testID="goal-title"
            label="Título"
            value={title}
            onChangeText={setTitle}
            placeholder="Meta del mes"
          />
          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Periodo</Text>
            <FilterChips
              value={period}
              onChange={(v) => setPeriod(v as PeriodType)}
              options={[
                { label: 'Diaria', value: 'daily' },
                { label: 'Semanal', value: 'weekly' },
                { label: 'Mensual', value: 'monthly' },
                { label: 'Personalizado', value: 'custom' },
              ]}
            />
          </View>
          <Input
            testID="goal-target"
            label="Monto objetivo"
            value={target}
            onChangeText={setTarget}
            keyboardType="numeric"
            placeholder="1000000"
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Input
                testID="goal-start"
                label="Inicio"
                value={startDate}
                onChangeText={setStartDate}
                placeholder="YYYY-MM-DD"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                testID="goal-end"
                label="Fin"
                value={endDate}
                onChangeText={setEndDate}
                placeholder="YYYY-MM-DD"
              />
            </View>
          </View>
          <Button testID="goal-save" title="Crear meta" onPress={onSave} loading={saving} icon="flag" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
