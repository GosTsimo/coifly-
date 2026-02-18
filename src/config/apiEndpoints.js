/**
 * Endpoints API - Constantes
 */

const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/register',
    LOGIN: '/login',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/refresh-token',
    VERIFY_OTP: '/verify-otp',
  },
  DEVICES: {
    ADD_DEVICE: '/add-device',
    REMOVE_DEVICE: '/remove-device',
  },
  USERS: {
    GET_PROFILE: '/user/profile',
    UPDATE_PROFILE: '/user/profile',
    DELETE_ACCOUNT: '/user/account',
  },
};

export default API_ENDPOINTS;
