import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/theme';
import { SearchBar } from './UI';
import { listCustomers, listProducts, Customer, Product } from '../db/queries';

export function CustomerPicker({
  visible,
  onClose,
  onSelect,
  testID,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (c: Customer | null) => void;
  testID?: string;
}) {
  const t = useTheme();
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Customer[]>([]);

  useEffect(() => {
    if (!visible) return;
    listCustomers(search).then(setRows);
  }, [visible, search]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.colors.background, padding: 16 }} testID={testID}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ flex: 1, color: t.colors.text, fontSize: 20, fontWeight: '800' }}>
            Seleccionar cliente
          </Text>
          <TouchableOpacity onPress={onClose} testID="picker-close">
            <Ionicons name="close" size={26} color={t.colors.text} />
          </TouchableOpacity>
        </View>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar cliente" />
        <TouchableOpacity
          testID="picker-no-customer"
          onPress={() => {
            onSelect(null);
            onClose();
          }}
          style={{
            marginTop: 12,
            padding: 14,
            borderRadius: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Ionicons name="person-remove-outline" size={20} color={t.colors.textMuted} />
          <Text style={{ color: t.colors.text, fontWeight: '600' }}>Sin cliente</Text>
        </TouchableOpacity>
        <FlatList
          data={rows}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ paddingTop: 12, gap: 8, paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`picker-customer-${item.id}`}
              onPress={() => {
                onSelect(item);
                onClose();
              }}
              style={{
                padding: 14,
                borderRadius: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
              }}
            >
              <Text style={{ color: t.colors.text, fontWeight: '600' }}>{item.name}</Text>
              {item.phone ? (
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{item.phone}</Text>
              ) : null}
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
}

export function ProductPicker({
  visible,
  onClose,
  onSelect,
  testID,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (p: Product) => void;
  testID?: string;
}) {
  const t = useTheme();
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Product[]>([]);

  useEffect(() => {
    if (!visible) return;
    listProducts(search).then(setRows);
  }, [visible, search]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.colors.background, padding: 16 }} testID={testID}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ flex: 1, color: t.colors.text, fontSize: 20, fontWeight: '800' }}>
            Seleccionar producto
          </Text>
          <TouchableOpacity onPress={onClose} testID="picker-close">
            <Ionicons name="close" size={26} color={t.colors.text} />
          </TouchableOpacity>
        </View>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar producto" />
        <FlatList
          data={rows}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ paddingTop: 12, gap: 8, paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`picker-product-${item.id}`}
              onPress={() => {
                onSelect(item);
                onClose();
              }}
              style={{
                padding: 14,
                borderRadius: 12,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                opacity: item.active ? 1 : 0.5,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: t.colors.text, fontWeight: '600', flex: 1 }} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                  ${item.price.toLocaleString('es-CO', { maximumFractionDigits: 0 })}
                </Text>
              </View>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                Stock: {item.stock}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
}
