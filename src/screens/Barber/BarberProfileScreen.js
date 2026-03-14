import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { pickImage, takePhoto } from '../../services/imageUploadService';
import { uploadAvatar } from '../../services/profileService';
import {
  getBarberProfile,
  getResolvedBarberId,
  updateBarberProfile,
} from '../../services/barberProfileService';

const COLORS = {
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',
  secondary: '#F0C96A',
  background: '#0B0B0F',
  surface: '#1E1E1E',
  surfaceLight: '#2A2A2A',
  surfaceElevated: '#383838',
  card: '#1E1E1E',
  white: '#FFFFFF',
  cream: '#F5ECD7',
  text: '#FFFFFF',
  textSecondary: '#9A8F88',
  textMuted: '#6B6460',
  textDisabled: '#4A4240',
  black: '#0D0D0D',
  success: '#2ECC71',
  successLight: 'rgba(46,204,113,0.15)',
  error: '#C44B2B',
  errorLight: 'rgba(196,75,43,0.15)',
  warning: '#D4A84B',
  warningLight: 'rgba(212,168,75,0.15)',
  info: '#1A6B6B',
  infoLight: 'rgba(26,107,107,0.15)',
  border: '#2A2A2A',
  borderLight: '#383838',
  overlay: 'rgba(0, 0, 0, 0.72)',
};

const EMPTY_PROFILE = {
  barberId: null,
  name: '',
  email: '',
  phone: '',
  avatar: null,
  bio: '',
  experience: '',
  specialties: [],
  salonName: '',
  status: 'available',
  city: '',
  memberSince: null,
};

const formatMemberSince = (dateValue) => {
  if (!dateValue) return 'Récemment';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue);
  return date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' });
};

const statusConfig = (status) => {
  if (status === 'available') {
    return { label: 'Disponible', color: COLORS.success, bgColor: COLORS.successLight };
  }
  return { label: 'Indisponible', color: COLORS.error, bgColor: COLORS.errorLight };
};

const InfoField = ({ icon, label, value, onChangeText, placeholder, editable = true, multiline = false, keyboardType = 'default' }) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline, !editable && styles.inputWrapDisabled]}>
      <Feather name={icon} size={16} color={COLORS.primary} style={styles.inputIcon} />
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline, !editable && styles.inputDisabled]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textDisabled}
        editable={editable}
        multiline={multiline}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
    </View>
  </View>
);

const MetricCard = ({ icon, label, value, tint }) => (
  <View style={styles.metricCard}>
    <View style={[styles.metricIcon, { backgroundColor: `${tint}20` }]}>
      <Feather name={icon} size={16} color={tint} />
    </View>
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
  </View>
);

const BarberProfileScreen = ({ navigation }) => {
  const [barberId, setBarberId] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [error, setError] = useState(null);

  const currentStatus = useMemo(() => statusConfig(profile.status), [profile.status]);

  const syncForm = useCallback((nextProfile) => {
    setProfile(nextProfile);
    setForm(nextProfile);
    setSpecialtiesText(Array.isArray(nextProfile.specialties) ? nextProfile.specialties.join(', ') : '');
  }, []);

  const loadProfile = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError(null);

      const resolvedId = await getResolvedBarberId();
      if (!resolvedId) {
        throw new Error('Impossible de récupérer votre identifiant coiffeur.');
      }

      setBarberId(resolvedId);
      const result = await getBarberProfile(resolvedId);
      syncForm({ ...EMPTY_PROFILE, ...result });
    } catch (loadError) {
      console.error('[BarberProfileScreen] Error loading profile:', loadError?.message || loadError);
      setError(loadError?.response?.data?.message || loadError?.message || 'Impossible de charger le profil.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [syncForm]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadProfile({ silent: true });
  }, [loadProfile]);

  const updateFormField = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handlePickPhoto = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Photo de profil', 'Choisissez la source', [
      {
        text: 'Galerie',
        onPress: async () => {
          const image = await pickImage({ aspect: [1, 1], quality: 0.8 });
          if (!image?.uri) return;
          setUploadingPhoto(true);
          try {
            const avatarUrl = await uploadAvatar(image.uri);
            setForm((prev) => ({ ...prev, avatar: avatarUrl?.url || avatarUrl?.avatar || avatarUrl || image.uri }));
            setProfile((prev) => ({ ...prev, avatar: avatarUrl?.url || avatarUrl?.avatar || avatarUrl || image.uri }));
          } catch (uploadError) {
            Alert.alert('Photo non envoyée', uploadError?.response?.data?.message || uploadError?.message || 'Impossible de mettre à jour la photo.');
          } finally {
            setUploadingPhoto(false);
          }
        },
      },
      {
        text: 'Caméra',
        onPress: async () => {
          const image = await takePhoto({ aspect: [1, 1], quality: 0.8 });
          if (!image?.uri) return;
          setUploadingPhoto(true);
          try {
            const avatarUrl = await uploadAvatar(image.uri);
            setForm((prev) => ({ ...prev, avatar: avatarUrl?.url || avatarUrl?.avatar || avatarUrl || image.uri }));
            setProfile((prev) => ({ ...prev, avatar: avatarUrl?.url || avatarUrl?.avatar || avatarUrl || image.uri }));
          } catch (uploadError) {
            Alert.alert('Photo non envoyée', uploadError?.response?.data?.message || uploadError?.message || 'Impossible de mettre à jour la photo.');
          } finally {
            setUploadingPhoto(false);
          }
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }, []);

  const handleCancelEdit = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditMode(false);
    setForm(profile);
    setSpecialtiesText(Array.isArray(profile.specialties) ? profile.specialties.join(', ') : '');
  }, [profile]);

  const handleSave = useCallback(async () => {
    if (!barberId) {
      Alert.alert('Erreur', 'Profil coiffeur introuvable.');
      return;
    }

    const nextSpecialties = specialtiesText.split(',').map((item) => item.trim()).filter(Boolean);
    const payload = {
      ...form,
      specialties: nextSpecialties,
    };

    try {
      setSaving(true);
      const updated = await updateBarberProfile(barberId, payload);
      syncForm({ ...payload, ...updated, specialties: nextSpecialties.length ? nextSpecialties : updated.specialties });
      setEditMode(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Profil mis à jour', 'Vos informations ont bien été enregistrées.');
    } catch (saveError) {
      console.error('[BarberProfileScreen] Error saving profile:', saveError?.message || saveError);
      Alert.alert('Enregistrement impossible', saveError?.response?.data?.message || saveError?.message || 'Impossible de mettre à jour le profil.');
    } finally {
      setSaving(false);
    }
  }, [barberId, form, specialtiesText, syncForm]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Mon profil</Text>
          <Text style={styles.headerSubtitle}>Vos informations barber</Text>
        </View>
        <TouchableOpacity
          style={[styles.editBtn, editMode && styles.editBtnActive]}
          onPress={() => setEditMode((prev) => !prev)}
          activeOpacity={0.8}
        >
          <Feather name={editMode ? 'x' : 'edit-2'} size={18} color={editMode ? COLORS.black : COLORS.primary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          contentContainerStyle={styles.body}
        >
          <Animatable.View animation="fadeIn" duration={400} style={styles.heroCard}>
            <TouchableOpacity style={styles.avatarWrap} onPress={handlePickPhoto} activeOpacity={editMode ? 0.8 : 1} disabled={!editMode || uploadingPhoto}>
              {form.avatar ? (
                <Image source={{ uri: form.avatar }} style={styles.avatarImage} resizeMode="cover" />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarFallbackText}>{(form.name || 'B').charAt(0).toUpperCase()}</Text>
                </View>
              )}
              {editMode ? (
                <View style={styles.avatarBadge}>
                  {uploadingPhoto ? <ActivityIndicator size="small" color={COLORS.black} /> : <Feather name="camera" size={16} color={COLORS.black} />}
                </View>
              ) : null}
            </TouchableOpacity>

            <Text style={styles.heroName}>{profile.name || 'Votre profil'}</Text>
            <Text style={styles.heroSalon}>{profile.salonName || 'Salon non renseigné'}</Text>
            <View style={[styles.statusPill, { backgroundColor: currentStatus.bgColor }]}>
              <View style={[styles.statusDot, { backgroundColor: currentStatus.color }]} />
              <Text style={[styles.statusText, { color: currentStatus.color }]}>{currentStatus.label}</Text>
            </View>

            <View style={styles.metricsRow}>
              <MetricCard icon="award" label="Expérience" value={profile.experience ? `${profile.experience} ans` : '—'} tint={COLORS.primary} />
              <MetricCard icon="map-pin" label="Ville" value={profile.city || '—'} tint={COLORS.info} />
              <MetricCard icon="calendar" label="Membre depuis" value={formatMemberSince(profile.memberSince)} tint={COLORS.success} />
            </View>
          </Animatable.View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Animatable.View animation="fadeInUp" delay={80} duration={380} style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Informations personnelles</Text>
              <Text style={styles.sectionHint}>{editMode ? 'Mode édition' : 'Lecture seule'}</Text>
            </View>

            <InfoField icon="user" label="Nom complet" value={form.name} onChangeText={(value) => updateFormField('name', value)} placeholder="Votre nom" editable={editMode} />
            <InfoField icon="mail" label="Email" value={form.email} onChangeText={() => {}} placeholder="Votre email" editable={false} />
            <InfoField icon="phone" label="Téléphone" value={form.phone} onChangeText={(value) => updateFormField('phone', value)} placeholder="06XXXXXXXX" editable={editMode} keyboardType="phone-pad" />
            <InfoField icon="map-pin" label="Ville" value={form.city} onChangeText={(value) => updateFormField('city', value)} placeholder="Votre ville" editable={editMode} />
          </Animatable.View>

          <Animatable.View animation="fadeInUp" delay={130} duration={380} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Présentation</Text>
            <InfoField icon="file-text" label="Bio" value={form.bio} onChangeText={(value) => updateFormField('bio', value)} placeholder="Parlez de votre style, vos spécialités, votre approche..." editable={editMode} multiline />
            <InfoField icon="trending-up" label="Années d'expérience" value={form.experience} onChangeText={(value) => updateFormField('experience', value)} placeholder="Ex: 4" editable={editMode} keyboardType="numeric" />

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Spécialités</Text>
              <View style={[styles.inputWrap, styles.inputWrapMultiline]}>
                <Feather name="scissors" size={16} color={COLORS.primary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  value={specialtiesText}
                  onChangeText={setSpecialtiesText}
                  placeholder="Fade, Barbe, Coupe classique..."
                  placeholderTextColor={COLORS.textDisabled}
                  editable={editMode}
                  multiline
                  textAlignVertical="top"
                />
              </View>
              <View style={styles.chipsWrap}>
                {(specialtiesText.split(',').map((item) => item.trim()).filter(Boolean)).map((item) => (
                  <View key={item} style={styles.chip}>
                    <Text style={styles.chipText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          </Animatable.View>

          <Animatable.View animation="fadeInUp" delay={180} duration={380} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Informations pro</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Salon</Text>
              <Text style={styles.infoValue}>{profile.salonName || 'Non lié à un salon'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>ID Barber</Text>
              <Text style={styles.infoValue}>{profile.barberId || barberId || '—'}</Text>
            </View>
          </Animatable.View>

          {editMode ? (
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={handleCancelEdit} activeOpacity={0.8} disabled={saving}>
                <Text style={styles.secondaryBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, saving && { opacity: 0.7 }]} onPress={handleSave} activeOpacity={0.85} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color={COLORS.black} /> : <Text style={styles.primaryBtnText}>Enregistrer</Text>}
              </TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  editBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  editBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  body: {
    padding: 20,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    alignItems: 'center',
  },
  avatarWrap: {
    width: 112,
    height: 112,
    borderRadius: 32,
    marginBottom: 16,
    position: 'relative',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    backgroundColor: COLORS.surfaceLight,
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.black,
  },
  avatarBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  heroName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  heroSalon: {
    marginTop: 4,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  statusPill: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    alignSelf: 'stretch',
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  metricLabel: {
    marginTop: 6,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  errorText: {
    marginTop: 14,
    marginBottom: -2,
    color: COLORS.error,
    fontSize: 12,
  },
  sectionCard: {
    marginTop: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  sectionHint: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  fieldGroup: {
    marginTop: 10,
  },
  fieldLabel: {
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  inputWrap: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.surfaceLight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  inputWrapMultiline: {
    minHeight: 110,
    alignItems: 'flex-start',
    paddingTop: 14,
  },
  inputWrapDisabled: {
    opacity: 0.7,
  },
  inputIcon: {
    marginTop: 2,
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  inputMultiline: {
    minHeight: 80,
  },
  inputDisabled: {
    color: COLORS.textSecondary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.warningLight,
    borderWidth: 1,
    borderColor: 'rgba(212,168,75,0.18)',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  infoValue: {
    flex: 1,
    marginLeft: 16,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  primaryBtn: {
    flex: 1.2,
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.black,
  },
});

export default BarberProfileScreen;
