import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, Input, ScreenHeader } from '../../src/components/UI';
import { createProduct } from '../../src/db/queries';

export default function NewProduct() {
  const t = useTheme();
  const router = useRouter();
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [stock, setStock] = useState('');
  const [notes, setNotes] = useState('');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<{ [k: string]: string }>({});
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    const newErr: { [k: string]: string } = {};
    if (!name.trim()) newErr.name = 'Nombre obligatorio';
    const priceN = parseFloat(price.replace(',', '.'));
    if (!isFinite(priceN) || priceN < 0) newErr.price = 'Precio inválido';
    setErrors(newErr);
    if (Object.keys(newErr).length > 0) return;
    setSaving(true);
    try {
      await createProduct({
        name: name.trim(),
        sku: sku.trim(),
        price: priceN,
        cost: parseFloat(cost.replace(',', '.')) || 0,
        stock: parseFloat(stock.replace(',', '.')) || 0,
        active: active ? 1 : 0,
        notes: notes.trim(),
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear el producto');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Nuevo producto" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          <Input
            testID="prod-name"
            label="Nombre *"
            value={name}
            onChangeText={(v) => {
              setName(v);
              setErrors({ ...errors, name: '' });
            }}
            placeholder="Camiseta básica"
            error={errors.name}
          />
          <Input testID="prod-sku" label="SKU" value={sku} onChangeText={setSku} placeholder="Opcional" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Input
                testID="prod-price"
                label="Precio *"
                value={price}
                onChangeText={(v) => {
                  setPrice(v);
                  setErrors({ ...errors, price: '' });
                }}
                placeholder="0"
                keyboardType="numeric"
                error={errors.price}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                testID="prod-cost"
                label="Costo"
                value={cost}
                onChangeText={setCost}
                placeholder="0"
                keyboardType="numeric"
              />
            </View>
          </View>
          <Input
            testID="prod-stock"
            label="Stock"
            value={stock}
            onChangeText={setStock}
            placeholder="0"
            keyboardType="numeric"
          />
          <Input
            testID="prod-notes"
            label="Notas"
            value={notes}
            onChangeText={setNotes}
            placeholder=""
            multiline
          />
          <TouchableOpacity
            testID="prod-active"
            onPress={() => setActive(!active)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 14,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: t.colors.border,
              backgroundColor: t.colors.surface,
            }}
          >
            <Text style={{ flex: 1, color: t.colors.text, fontWeight: '600' }}>Producto activo</Text>
            <View
              style={{
                width: 48,
                height: 28,
                borderRadius: 14,
                backgroundColor: active ? t.colors.primary : t.colors.border,
                paddingHorizontal: 2,
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: '#fff',
                  alignSelf: active ? 'flex-end' : 'flex-start',
                }}
              />
            </View>
          </TouchableOpacity>
          <Button testID="prod-save" title="Guardar producto" onPress={onSave} loading={saving} icon="checkmark" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
