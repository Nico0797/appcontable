import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  TextInputProps,
  ScrollView,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { Ionicons } from '@expo/vector-icons';

// ============== Card ==============
export function Card({
  children,
  style,
  testID,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  testID?: string;
}) {
  const t = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: t.colors.surface,
          borderRadius: t.radius.lg,
          padding: 16,
          borderWidth: t.isDark ? 1 : 0,
          borderColor: t.colors.border,
        },
        t.shadow,
        style as any,
      ]}
    >
      {children}
    </View>
  );
}

// ============== Button ==============
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  icon,
  style,
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
  testID?: string;
}) {
  const t = useTheme();
  const heights = { sm: 36, md: 48, lg: 56 };
  const fontSizes = { sm: 14, md: 16, lg: 17 };

  let bg = t.colors.primary;
  let fg = t.colors.primaryFg;
  let borderColor: string | undefined = undefined;
  if (variant === 'secondary') {
    bg = t.colors.surfaceAlt;
    fg = t.colors.text;
    borderColor = t.colors.border;
  } else if (variant === 'ghost') {
    bg = 'transparent';
    fg = t.colors.primary;
  } else if (variant === 'danger') {
    bg = t.colors.error;
    fg = '#fff';
  } else if (variant === 'success') {
    bg = t.colors.success;
    fg = '#fff';
  }
  if (disabled || loading) {
    bg = variant === 'ghost' ? 'transparent' : t.colors.border;
    fg = t.colors.textMuted;
  }

  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        {
          height: heights[size],
          backgroundColor: bg,
          borderRadius: t.radius.md,
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderWidth: borderColor ? 1 : 0,
          borderColor: borderColor,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={fontSizes[size] + 2} color={fg} /> : null}
          <Text style={{ color: fg, fontWeight: '700', fontSize: fontSizes[size] }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// ============== Input ==============
export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  multiline,
  keyboardType,
  testID,
  rightIcon,
  onRightIconPress,
  ...rest
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  error?: string | null;
  multiline?: boolean;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  testID?: string;
} & Partial<TextInputProps>) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text style={{ color: t.colors.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: t.colors.surface,
          borderRadius: t.radius.md,
          borderWidth: 1,
          borderColor: error ? t.colors.error : t.colors.border,
          paddingHorizontal: 14,
        }}
      >
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={t.colors.textMuted}
          multiline={multiline}
          keyboardType={keyboardType}
          style={{
            flex: 1,
            color: t.colors.text,
            fontSize: 16,
            paddingVertical: multiline ? 12 : 14,
            minHeight: multiline ? 80 : 48,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
          {...rest}
        />
        {rightIcon ? (
          <TouchableOpacity onPress={onRightIconPress}>
            <Ionicons name={rightIcon} size={20} color={t.colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text style={{ color: t.colors.error, fontSize: 12 }}>{error}</Text>
      ) : null}
    </View>
  );
}

// ============== Badge ==============
export function Badge({
  label,
  variant = 'neutral',
  testID,
}: {
  label: string;
  variant?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
  testID?: string;
}) {
  const t = useTheme();
  const map: any = {
    neutral: { bg: t.colors.surfaceAlt, fg: t.colors.textMuted },
    success: { bg: t.colors.successBg, fg: t.colors.success },
    warning: { bg: t.colors.warningBg, fg: t.colors.warning },
    error: { bg: t.colors.errorBg, fg: t.colors.error },
    info: { bg: t.colors.infoBg, fg: t.colors.info },
  };
  const c = map[variant];
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: c.bg,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

// ============== EmptyState ==============
export function EmptyState({
  icon = 'cube-outline',
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <View
      testID={testID}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        gap: 10,
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: t.colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={32} color={t.colors.textMuted} />
      </View>
      <Text style={{ color: t.colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>
        {title}
      </Text>
      {message ? (
        <Text
          style={{
            color: t.colors.textMuted,
            fontSize: 14,
            textAlign: 'center',
            lineHeight: 20,
            maxWidth: 320,
          }}
        >
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: 12 }}>
          <Button title={actionLabel} onPress={onAction} icon="add" />
        </View>
      ) : null}
    </View>
  );
}

// ============== KPI Card ==============
export function KpiCard({
  label,
  value,
  icon,
  trend,
  color,
  testID,
}: {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  trend?: string;
  color?: string;
  testID?: string;
}) {
  const t = useTheme();
  const accent = color ?? t.colors.primary;
  return (
    <View
      testID={testID}
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.lg,
        padding: 12,
        gap: 4,
        borderWidth: t.isDark ? 1 : 0,
        borderColor: t.colors.border,
        ...(t.isDark ? {} : (t.shadow as any)),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon ? (
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: accent + '22',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={icon} size={14} color={accent} />
          </View>
        ) : null}
        <Text
          numberOfLines={1}
          style={{ color: t.colors.textMuted, fontSize: 11, fontWeight: '600', flex: 1 }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{ color: t.colors.text, fontSize: 17, fontWeight: '800', flexShrink: 1 }}
      >
        {value}
      </Text>
      {trend ? (
        <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>{trend}</Text>
      ) : null}
    </View>
  );
}

// ============== Section Header ==============
export function SectionHeader({ title, action, onActionPress }: { title: string; action?: string; onActionPress?: () => void }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
        marginTop: 8,
        marginBottom: 8,
      }}
    >
      <Text style={{ color: t.colors.text, fontSize: 17, fontWeight: '800' }}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={onActionPress}>
          <Text style={{ color: t.colors.primary, fontSize: 14, fontWeight: '600' }}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// ============== FilterChips ==============
export function FilterChips<T extends string | number>({
  options,
  value,
  onChange,
  testID,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
      testID={testID}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <TouchableOpacity
            key={String(opt.value)}
            testID={`chip-${opt.value}`}
            onPress={() => onChange(opt.value)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: active ? t.colors.primary : t.colors.surface,
              borderWidth: 1,
              borderColor: active ? t.colors.primary : t.colors.border,
            }}
          >
            <Text
              style={{
                color: active ? t.colors.primaryFg : t.colors.text,
                fontWeight: '600',
                fontSize: 13,
              }}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ============== Screen Header ==============
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  rightAction,
  testID,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <View
      testID={testID}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: t.colors.background,
      }}
    >
      {onBack ? (
        <TouchableOpacity
          testID="header-back"
          onPress={onBack}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
          }}
        >
          <Ionicons name="chevron-back" size={20} color={t.colors.text} />
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.colors.text, fontSize: 22, fontWeight: '800' }}>{title}</Text>
        {subtitle ? (
          <Text style={{ color: t.colors.textMuted, fontSize: 13, marginTop: 2 }}>{subtitle}</Text>
        ) : null}
      </View>
      {rightAction}
    </View>
  );
}

// ============== FAB ==============
export function FAB({
  icon = 'add',
  onPress,
  testID,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        position: 'absolute',
        bottom: 24,
        right: 20,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: t.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: t.colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
      }}
    >
      <Ionicons name={icon} size={28} color={t.colors.primaryFg} />
    </TouchableOpacity>
  );
}

// ============== SearchBar ==============
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Buscar...',
  testID,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: t.colors.surface,
        borderRadius: 14,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: t.colors.border,
      }}
    >
      <Ionicons name="search" size={18} color={t.colors.textMuted} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.colors.textMuted}
        style={{ flex: 1, color: t.colors.text, fontSize: 15, paddingVertical: 12 }}
      />
      {value ? (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={18} color={t.colors.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
