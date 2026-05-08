import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, Input, ScreenHeader } from '../../src/components/UI';
import { createCustomer } from '../../src/db/queries';

export default function NewCustomer() {
  const t = useTheme();
  const router = useRouter();
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    if (!name.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    setSaving(true);
    try {
      await createCustomer({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        active: active ? 1 : 0,
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear el cliente');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Nuevo cliente" onBack={() => router.back()} testID="new-customer-header" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          <Input
            testID="input-name"
            label="Nombre *"
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError(null);
            }}
            placeholder="Nombre del cliente"
            error={error}
          />
          <Input
            testID="input-phone"
            label="Teléfono"
            value={phone}
            onChangeText={setPhone}
            placeholder="Opcional"
            keyboardType="phone-pad"
          />
          <Input
            testID="input-address"
            label="Dirección"
            value={address}
            onChangeText={setAddress}
            placeholder="Opcional"
          />
          <Input
            testID="input-notes"
            label="Notas"
            value={notes}
            onChangeText={setNotes}
            placeholder="Notas internas"
            multiline
          />
          <TouchableOpacity
            testID="toggle-active"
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
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.colors.text, fontWeight: '600' }}>Cliente activo</Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                Puede aparecer en nuevas ventas
              </Text>
            </View>
            <View
              style={{
                width: 48,
                height: 28,
                borderRadius: 14,
                backgroundColor: active ? t.colors.primary : t.colors.border,
                justifyContent: 'center',
                paddingHorizontal: 2,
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
          <Button testID="save-customer" title="Guardar cliente" onPress={onSave} loading={saving} icon="checkmark" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
