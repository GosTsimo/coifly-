/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * COIFLY UI COMPONENTS v2.0 - PREMIUM EDITION
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Composants UI réutilisables et modernisés pour Coifly
 * Design cohérent, animations fluides, expérience premium
 */

import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  TextInput,
  Dimensions,
} from 'react-native';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';

import {
  COLORS,
  TYPOGRAPHY,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  ANIMATIONS,
  LAYOUT,
  Utils,
} from '../constants/DesignSystem';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════════════════════
// ── BOUTON PREMIUM ────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Button = ({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, ghost
  size = 'md', // sm, md, lg
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  style,
  textStyle,
  haptic = true,
  animation = true,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (animation && !disabled && !loading) {
      Animated.spring(scaleAnim, {
        toValue: 0.96,
        friction: 8,
        tension: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    if (animation && !disabled && !loading) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePress = () => {
    if (!disabled && !loading) {
      if (haptic) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onPress?.();
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: COLORS.primary,
          ...SHADOWS.button,
        };
      case 'secondary':
        return {
          backgroundColor: COLORS.surfaceLight,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: COLORS.primary,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
        };
      default:
        return {};
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'primary':
        return COLORS.white;
      case 'secondary':
        return COLORS.text;
      case 'outline':
      case 'ghost':
        return COLORS.primary;
      default:
        return COLORS.white;
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return { height: 40, paddingHorizontal: SPACING['4'] };
      case 'lg':
        return { height: 56, paddingHorizontal: SPACING['6'] };
      default:
        return { height: LAYOUT.buttonHeight, paddingHorizontal: SPACING['5'] };
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'sm':
        return TYPOGRAPHY.size.sm;
      case 'lg':
        return TYPOGRAPHY.size.lg;
      default:
        return TYPOGRAPHY.size.base;
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.button,
          getVariantStyles(),
          getSizeStyles(),
          (disabled || loading) && styles.buttonDisabled,
          style,
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
        disabled={disabled || loading}
      >
        {loading ? (
          <ActivityIndicator color={getTextColor()} size="small" />
        ) : (
          <>
            {icon && iconPosition === 'left' && (
              <Feather name={icon} size={18} color={getTextColor()} />
            )}
            <Text
              style={[
                styles.buttonText,
                {
                  color: getTextColor(),
                  fontSize: getTextSize(),
                },
                textStyle,
              ]}
            >
              {title}
            </Text>
            {icon && iconPosition === 'right' && (
              <Feather name={icon} size={18} color={getTextColor()} />
            )}
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── INPUT PREMIUM ─────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Input = ({
  placeholder,
  value,
  onChangeText,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  error,
  disabled = false,
  style,
  inputStyle,
  onFocus,
  onBlur,
  rightElement,
  multiline = false,
  numberOfLines = 1,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const borderColorAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(borderColorAnim, {
      toValue: isFocused ? 1 : 0,
      duration: ANIMATIONS.duration.fast,
      useNativeDriver: false,
    }).start();
  }, [isFocused]);

  const borderColor = borderColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? COLORS.error : COLORS.border, COLORS.primary],
  });

  const handleFocus = () => {
    setIsFocused(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onFocus?.();
  };

  const handleBlur = () => {
    setIsFocused(false);
    onBlur?.();
  };

  return (
    <Animated.View
      style={[
        styles.inputContainer,
        {
          borderColor: borderColor,
          backgroundColor: disabled ? COLORS.surface : COLORS.card,
        },
        isFocused && styles.inputContainerFocused,
        style,
      ]}
    >
      {icon && (
        <Feather
          name={icon}
          size={20}
          color={isFocused ? COLORS.primary : COLORS.textMuted}
        />
      )}
      <TextInput
        style={[
          styles.input,
          {
            color: disabled ? COLORS.textDisabled : COLORS.text,
            minHeight: multiline ? numberOfLines * 24 : undefined,
          },
          inputStyle,
        ]}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textPlaceholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={!disabled}
        onFocus={handleFocus}
        onBlur={handleBlur}
        multiline={multiline}
        numberOfLines={multiline ? numberOfLines : 1}
      />
      {rightElement}
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── CARD PREMIUM ──────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Card = ({
  children,
  onPress,
  variant = 'default', // default, elevated, outline
  padding = 'md', // none, sm, md, lg
  style,
  animation = true,
  delay = 0,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (onPress && animation) {
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    if (onPress && animation) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: COLORS.cardElevated,
          ...SHADOWS.lg,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: COLORS.border,
        };
      default:
        return {
          backgroundColor: COLORS.card,
          ...SHADOWS.card,
        };
    }
  };

  const getPadding = () => {
    switch (padding) {
      case 'none':
        return 0;
      case 'sm':
        return SPACING['3'];
      case 'lg':
        return SPACING['6'];
      default:
        return SPACING['5'];
    }
  };

  const CardContent = (
    <Animated.View
      style={[
        styles.card,
        getVariantStyles(),
        { padding: getPadding() },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
        >
          {CardContent}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  if (animation) {
    return (
      <Animatable.View
        animation="fadeInUp"
        delay={delay}
        duration={ANIMATIONS.duration.normal}
        useNativeDriver
      >
        {CardContent}
      </Animatable.View>
    );
  }

  return CardContent;
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── BADGE PREMIUM ─────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Badge = ({
  text,
  variant = 'default', // default, primary, success, warning, error
  size = 'md', // sm, md
  icon,
  style,
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: `${COLORS.primary}20`,
          borderColor: `${COLORS.primary}40`,
        };
      case 'success':
        return {
          backgroundColor: COLORS.successLight,
          borderColor: `${COLORS.success}40`,
        };
      case 'warning':
        return {
          backgroundColor: COLORS.warningLight,
          borderColor: `${COLORS.warning}40`,
        };
      case 'error':
        return {
          backgroundColor: COLORS.errorLight,
          borderColor: `${COLORS.error}40`,
        };
      default:
        return {
          backgroundColor: COLORS.surfaceLight,
          borderColor: COLORS.border,
        };
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'primary':
        return COLORS.primary;
      case 'success':
        return COLORS.success;
      case 'warning':
        return COLORS.warning;
      case 'error':
        return COLORS.error;
      default:
        return COLORS.textSecondary;
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          paddingHorizontal: SPACING['2'],
          paddingVertical: 2,
        };
      default:
        return {
          paddingHorizontal: SPACING['3'],
          paddingVertical: SPACING['1'],
        };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm':
        return TYPOGRAPHY.size.xs;
      default:
        return TYPOGRAPHY.size.sm;
    }
  };

  return (
    <View
      style={[
        styles.badge,
        getVariantStyles(),
        getSizeStyles(),
        style,
      ]}
    >
      {icon && (
        <Feather name={icon} size={size === 'sm' ? 10 : 12} color={getTextColor()} />
      )}
      <Text style={[styles.badgeText, { color: getTextColor(), fontSize: getFontSize() }]}>
        {text}
      </Text>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── AVATAR PREMIUM ────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Avatar = ({
  source,
  name,
  size = 'md', // xs, sm, md, lg, xl, 2xl
  borderColor,
  style,
}) => {
  const getSize = () => {
    switch (size) {
      case 'xs':
        return LAYOUT.avatar.xs;
      case 'sm':
        return LAYOUT.avatar.sm;
      case 'lg':
        return LAYOUT.avatar.lg;
      case 'xl':
        return LAYOUT.avatar.xl;
      case '2xl':
        return LAYOUT.avatar['2xl'];
      default:
        return LAYOUT.avatar.md;
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'xs':
        return 10;
      case 'sm':
        return 12;
      case 'lg':
        return 20;
      case 'xl':
        return 28;
      case '2xl':
        return 36;
      default:
        return 16;
    }
  };

  const dimension = getSize();
  const initials = Utils.getInitials(name);

  return (
    <View
      style={[
        styles.avatar,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          borderColor: borderColor || `${COLORS.primary}30`,
        },
        style,
      ]}
    >
      {source ? (
        <Animated.Image
          source={{ uri: source }}
          style={[
            styles.avatarImage,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
        />
      ) : (
        <View
          style={[
            styles.avatarFallback,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
        >
          <Text style={[styles.avatarText, { fontSize: getFontSize() }]}>
            {initials}
          </Text>
        </View>
      )}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── SKELETON LOADER ───────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const Skeleton = ({ width, height, borderRadius = BORDER_RADIUS.md, style }) => {
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── SECTION HEADER ────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const SectionHeader = ({
  title,
  subtitle,
  icon,
  actionText,
  onAction,
  delay = 0,
}) => {
  return (
    <Animatable.View
      animation="fadeIn"
      delay={delay}
      duration={ANIMATIONS.duration.normal}
      style={styles.sectionHeader}
    >
      <View style={styles.sectionHeaderLeft}>
        {icon && (
          <View style={styles.sectionHeaderIcon}>
            <Feather name={icon} size={16} color={COLORS.primary} />
          </View>
        )}
        <View>
          <Text style={styles.sectionHeaderTitle}>{title}</Text>
          {subtitle && (
            <Text style={styles.sectionHeaderSubtitle}>{subtitle}</Text>
          )}
        </View>
      </View>
      {actionText && onAction && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
          <Text style={styles.sectionHeaderAction}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── EMPTY STATE ───────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export const EmptyState = ({
  icon,
  title,
  description,
  actionText,
  onAction,
  delay = 0,
}) => {
  return (
    <Animatable.View
      animation="fadeIn"
      delay={delay}
      duration={ANIMATIONS.duration.slow}
      style={styles.emptyState}
    >
      <View style={styles.emptyStateIcon}>
        <Feather name={icon} size={48} color={COLORS.textMuted} />
      </View>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      {description && (
        <Text style={styles.emptyStateDescription}>{description}</Text>
      )}
      {actionText && onAction && (
        <Button
          title={actionText}
          onPress={onAction}
          variant="primary"
          size="sm"
          style={{ marginTop: SPACING['6'] }}
        />
      )}
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── STYLES ────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  // Button styles
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING['2'],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontWeight: TYPOGRAPHY.weight.semiBold,
    letterSpacing: TYPOGRAPHY.letterSpacing.wide,
  },

  // Input styles
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: LAYOUT.inputHeight,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING['4'],
    gap: SPACING['3'],
  },
  inputContainerFocused: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  input: {
    flex: 1,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.medium,
    paddingVertical: 0,
  },

  // Card styles
  card: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
  },

  // Badge styles
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    gap: SPACING['1'],
  },
  badgeText: {
    fontWeight: TYPOGRAPHY.weight.semiBold,
    letterSpacing: TYPOGRAPHY.letterSpacing.wide,
  },

  // Avatar styles
  avatar: {
    borderWidth: 2,
    overflow: 'hidden',
  },
  avatarImage: {
    resizeMode: 'cover',
  },
  avatarFallback: {
    backgroundColor: `${COLORS.primary}18`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.weight.bold,
  },

  // Skeleton styles
  skeleton: {
    backgroundColor: COLORS.surfaceLight,
  },

  // Section header styles
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING['4'],
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING['3'],
  },
  sectionHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: `${COLORS.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderTitle: {
    fontSize: TYPOGRAPHY.size.lg,
    fontWeight: TYPOGRAPHY.weight.bold,
    color: COLORS.text,
    letterSpacing: TYPOGRAPHY.letterSpacing.tight,
  },
  sectionHeaderSubtitle: {
    fontSize: TYPOGRAPHY.size.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  sectionHeaderAction: {
    fontSize: TYPOGRAPHY.size.sm,
    fontWeight: TYPOGRAPHY.weight.semiBold,
    color: COLORS.primary,
  },

  // Empty state styles
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING['12'],
    paddingHorizontal: SPACING['6'],
  },
  emptyStateIcon: {
    width: 96,
    height: 96,
    borderRadius: BORDER_RADIUS['3xl'],
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING['6'],
    ...SHADOWS.sm,
  },
  emptyStateTitle: {
    fontSize: TYPOGRAPHY.size.xl,
    fontWeight: TYPOGRAPHY.weight.bold,
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyStateDescription: {
    fontSize: TYPOGRAPHY.size.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING['2'],
    lineHeight: TYPOGRAPHY.lineHeight.relaxed * TYPOGRAPHY.size.base,
  },
});

// ═══════════════════════════════════════════════════════════════════════════════
// ── EXPORT PAR DÉFAUT ─────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  Button,
  Input,
  Card,
  Badge,
  Avatar,
  Skeleton,
  SectionHeader,
  EmptyState,
};
