import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore, updateBusinessSettings } from '../../src/store/store';
import { Button, Card, FilterChips, Input, ScreenHeader, SectionHeader } from '../../src/components/UI';
import { resetAllData } from '../../src/db/database';
import { maybeSeedInitialData } from '../../src/db/seeds';
import { exportBackup, importBackup, exportSalesCsv, exportExpensesCsv, exportCustomersCsv, exportProductsCsv } from '../../src/utils/backup';

const COLORS = [
  { label: 'Azul', value: '#2563EB' },
  { label: 'Verde', value: '#059669' },
  { label: 'Morado', value: '#7C3AED' },
  { label: 'Naranja', value: '#EA580C' },
  { label: 'Rosa', value: '#DB2777' },
  { label: 'Rojo', value: '#DC2626' },
];

export default function SettingsScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const loadSettings = useAppStore((s) => s.loadSettings);

  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [currency, setCurrency] = useState('COP');
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setBusinessName(settings.business_name);
      setOwnerName(settings.owner_name);
      setBusinessType(settings.business_type);
      setCurrency(settings.currency);
      setPrimaryColor(settings.primary_color);
    }
  }, [settings]);

  const onSave = async () => {
    if (!businessName.trim()) {
      Alert.alert('Error', 'El nombre del negocio es obligatorio');
      return;
    }
    setSaving(true);
    try {
      await updateBusinessSettings({
        business_name: businessName.trim(),
        owner_name: ownerName.trim(),
        business_type: businessType.trim(),
        currency,
        primary_color: primaryColor,
      });
      triggerRefresh();
      Alert.alert('Listo', 'Configuración guardada');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const onResetData = () => {
    Alert.alert(
      'Borrar todos los datos',
      'Esto eliminará TODOS los clientes, productos, ventas, pedidos, gastos y metas. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirmar borrado',
              '¿Estás completamente seguro? Se perderán todos tus datos.',
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Sí, borrar todo',
                  style: 'destructive',
                  onPress: async () => {
                    await resetAllData();
                    triggerRefresh();
                    Alert.alert('Datos borrados', 'Todos los registros han sido eliminados.');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const onLoadSeeds = async () => {
    Alert.alert('Cargar datos de ejemplo', 'Se agregarán productos, clientes y ventas de muestra. ¿Continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cargar',
        onPress: async () => {
          await resetAllData();
          await maybeSeedInitialData();
          triggerRefresh();
          Alert.alert('Listo', 'Datos de ejemplo cargados.');
        },
      },
    ]);
  };

  const onExport = async () => {
    const r = await exportBackup();
    Alert.alert(r.ok ? 'Listo' : 'Error', r.message);
  };

  const onImport = () => {
    Alert.alert(
      'Importar respaldo',
      'Se reemplazarán todos los datos actuales con los del respaldo. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Importar',
          onPress: async () => {
            const r = await importBackup();
            Alert.alert(r.ok ? 'Listo' : 'Aviso', r.message);
            if (r.ok) {
              await loadSettings();
              triggerRefresh();
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Configuración" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          <SectionHeader title="Negocio" />
          <Input
            testID="settings-name"
            label="Nombre del negocio"
            value={businessName}
            onChangeText={setBusinessName}
          />
          <Input
            testID="settings-owner"
            label="Nombre del dueño/a"
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Opcional"
          />
          <Input
            testID="settings-type"
            label="Tipo de negocio (texto libre)"
            value={businessType}
            onChangeText={setBusinessType}
            placeholder="Tienda, panadería, restaurante…"
          />
          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Modo de la app</Text>
            <FilterChips
              testID="settings-kind"
              value={businessType.toLowerCase().includes('servic') ? 'services' : businessType.toLowerCase().includes('comid') || businessType.toLowerCase().includes('aliment') || businessType.toLowerCase().includes('food') ? 'food' : businessType.toLowerCase().includes('product') ? 'products' : 'general'}
              onChange={(v) => {
                const labelMap: Record<string, string> = {
                  general: 'General',
                  products: 'Productos',
                  services: 'Servicios',
                  food: 'Comida / alimentos',
                };
                setBusinessType(labelMap[v as string] ?? 'General');
              }}
              options={[
                { label: 'General', value: 'general' },
                { label: 'Productos', value: 'products' },
                { label: 'Servicios', value: 'services' },
                { label: 'Comida', value: 'food' },
              ]}
            />
            <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>
              Cambia textos y sugerencias (Producto/Servicio, alertas de stock, categorías de gastos).
            </Text>
          </View>

          <SectionHeader title="Moneda" />
          <FilterChips
            value={currency}
            onChange={(v) => setCurrency(v as string)}
            options={[
              { label: 'COP', value: 'COP' },
              { label: 'USD', value: 'USD' },
              { label: 'MXN', value: 'MXN' },
              { label: 'ARS', value: 'ARS' },
              { label: 'EUR', value: 'EUR' },
            ]}
          />

          <SectionHeader title="Color principal" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {COLORS.map((c) => {
              const selected = primaryColor === c.value;
              return (
                <TouchableOpacity
                  key={c.value}
                  testID={`color-${c.value}`}
                  onPress={() => setPrimaryColor(c.value)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 999,
                    backgroundColor: selected ? c.value : t.colors.surface,
                    borderWidth: 1,
                    borderColor: selected ? c.value : t.colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: c.value,
                      borderWidth: 1,
                      borderColor: '#fff',
                    }}
                  />
                  <Text style={{ color: selected ? '#fff' : t.colors.text, fontWeight: '600' }}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Button testID="save-settings" title="Guardar configuración" onPress={onSave} loading={saving} icon="checkmark" />

          <SectionHeader title="Respaldos" />
          <Card>
            <View style={{ gap: 8 }}>
              <Button
                testID="export-backup"
                title="Exportar respaldo completo (JSON)"
                onPress={onExport}
                variant="secondary"
                icon="cloud-upload-outline"
              />
              <Button
                testID="import-backup"
                title="Importar respaldo"
                onPress={onImport}
                variant="secondary"
                icon="cloud-download-outline"
              />
            </View>
          </Card>

          <SectionHeader title="Exportar reportes (CSV)" />
          <Card>
            <View style={{ gap: 8 }}>
              <Button
                testID="export-csv-sales"
                title="Ventas (CSV)"
                onPress={async () => {
                  const r = await exportSalesCsv();
                  Alert.alert(r.ok ? 'Listo' : 'Error', r.message);
                }}
                variant="secondary"
                icon="document-text-outline"
              />
              <Button
                testID="export-csv-expenses"
                title="Gastos (CSV)"
                onPress={async () => {
                  const r = await exportExpensesCsv();
                  Alert.alert(r.ok ? 'Listo' : 'Error', r.message);
                }}
                variant="secondary"
                icon="document-text-outline"
              />
              <Button
                testID="export-csv-customers"
                title="Clientes (CSV)"
                onPress={async () => {
                  const r = await exportCustomersCsv();
                  Alert.alert(r.ok ? 'Listo' : 'Error', r.message);
                }}
                variant="secondary"
                icon="document-text-outline"
              />
              <Button
                testID="export-csv-products"
                title="Productos (CSV)"
                onPress={async () => {
                  const r = await exportProductsCsv();
                  Alert.alert(r.ok ? 'Listo' : 'Error', r.message);
                }}
                variant="secondary"
                icon="document-text-outline"
              />
            </View>
          </Card>

          <SectionHeader title="Datos" />
          <Card>
            <View style={{ gap: 8 }}>
              <Button
                title="Cargar datos de ejemplo"
                onPress={onLoadSeeds}
                variant="secondary"
                icon="sparkles-outline"
              />
              <Button
                testID="reset-data"
                title="Borrar todos los datos"
                onPress={onResetData}
                variant="danger"
                icon="trash"
              />
            </View>
          </Card>

          <View style={{ alignItems: 'center', marginTop: 24, gap: 4 }}>
            <Ionicons name="phone-portrait" size={28} color={t.colors.textMuted} />
            <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
              Mi Negocio Local · v1.0
            </Text>
            <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>
              100% offline · Datos almacenados localmente
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
