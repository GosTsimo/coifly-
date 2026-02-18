/**
 * Utilitaires de validation
 */

/**
 * Valide le nom (minimum 2 caractères)
 */
export const validateName = (name) => {
  if (!name || name.trim().length < 2) {
    return 'Le nom doit contenir au moins 2 caractères';
  }
  return null;
};

/**
 * Valide le numéro de téléphone (format international ou local)
 */
export const validatePhone = (phone) => {
  if (!phone || phone.trim().length === 0) {
    return 'Le téléphone est requis';
  }

  // Expression régulière pour différents formats
  // +33612345678, 0612345678, +1(555)123-4567, etc.
  const phoneRegex = /^[\d\s\-\+\(\)]{7,}$/;

  if (!phoneRegex.test(phone)) {
    return 'Le numéro de téléphone est invalide';
  }

  return null;
};

/**
 * Valide l'email (optionnel)
 */
export const validateEmail = (email) => {
  if (!email || email.trim().length === 0) {
    return null; // Email optionnel
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    return 'L\'email est invalide';
  }

  return null;
};

/**
 * Valide un email ou un numéro de téléphone
 */
export const validateEmailOrPhone = (value) => {
  if (!value || value.trim().length === 0) {
    return 'L\'email ou le téléphone est requis';
  }

  const trimmedValue = value.trim();

  // Regex pour email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Regex pour téléphone (divers formats)
  const phoneRegex = /^[\d\s\-\+\(\)]{7,}$/;

  // Vérifier si c'est un email ou un téléphone valide
  if (emailRegex.test(trimmedValue) || phoneRegex.test(trimmedValue)) {
    return null;
  }

  return 'Veuillez entrer un email ou un téléphone valide';
};

/**
 * Valide que les deux mots de passe correspondent
 */
export const validatePasswordMatch = (password, confirmPassword) => {
  if (!password || !confirmPassword) {
    return 'Veuillez confirmer votre mot de passe';
  }

  if (password !== confirmPassword) {
    return 'Les mots de passe ne correspondent pas';
  }

  return null;
};

/**
 * Valide le mot de passe pour l'enregistrement (minimum 8 caractères)
 */
export const validatePassword = (password) => {
  if (!password || password.length === 0) {
    return 'Le mot de passe est requis';
  }

  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères';
  }

  return null;
};

/**
 * Valide le mot de passe (minimum 8 caractères)
 */
export const validatePasswordForLogin = (password) => {
  if (!password || password.length === 0) {
    return 'Le mot de passe est requis';
  }

  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères';
  }

  return null;
};

/**
 * Validation complète du formulaire de login
 */
export const validateLoginForm = (formData) => {
  const errors = {};

  const emailOrPhoneError = validateEmailOrPhone(formData.email_or_phone);
  if (emailOrPhoneError) errors.email_or_phone = emailOrPhoneError;

  const passwordError = validatePasswordForLogin(formData.password);
  if (passwordError) errors.password = passwordError;

  return Object.keys(errors).length > 0 ? errors : null;
};

/**
 * Validation complète du formulaire
 */
export const validateRegisterForm = (formData) => {
  const errors = {};

  const nameError = validateName(formData.name);
  if (nameError) errors.name = nameError;

  const phoneError = validatePhone(formData.phone);
  if (phoneError) errors.phone = phoneError;

  const emailError = validateEmail(formData.email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePassword(formData.password);
  if (passwordError) errors.password = passwordError;

  const passwordMatchError = validatePasswordMatch(
    formData.password,
    formData.confirmPassword
  );
  if (passwordMatchError) errors.confirmPassword = passwordMatchError;

  console.log('[validators] 🔍 validateRegisterForm result:', Object.keys(errors).length > 0 ? errors : null);
  return Object.keys(errors).length > 0 ? errors : null;
};
