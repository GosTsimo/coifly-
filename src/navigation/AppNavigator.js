import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Import des écrans Auth
import WelcomeScreen from '../screens/Auth/WelcomeScreen';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';


// Import des écrans Client
import HomeScreen from '../screens/Client/HomeScreen';
import SalonDetailScreen from '../screens/Client/SalonDetailScreen';
import SalonSearchScreen from '../screens/Client/SalonSearchScreen';
import MyBookingsScreen from '../screens/Client/MyBookingsScreen';
import ProfileScreen from '../screens/Client/ProfileScreen';
import HelpScreen from '../screens/Client/HelpScreen';
import NotificationsScreen from '../screens/Client/NotificationsScreen';
import SettingsScreen from '../screens/Client/SettingsScreen';
import BookingScreen from '../screens/Client/BookingScreen';

// Import des écrans Salon Owner
import SalonOnboardingScreen from '../screens/SalonOwner/SalonOnboardingScreen';
import SalonOwnerHomeScreen from '../screens/SalonOwner/SalonOwnerHomeScreen';
import SalonBookingsScreen from '../screens/SalonOwner/SalonBookingsScreen';
import SalonServicesScreen from '../screens/SalonOwner/SalonServicesScreen';
import SalonHoursScreen from '../screens/SalonOwner/SalonHoursScreen';
import SalonClientsScreen from '../screens/SalonOwner/SalonClientsScreen';
import SalonDetailsScreen from '../screens/SalonOwner/SalonDetailsScreen';
import SalonReviewsScreen from '../screens/SalonOwner/SalonReviewsScreen';
import SalonNotificationsScreen from '../screens/SalonOwner/SalonNotificationsScreen';
import SalonSettingsScreen from '../screens/SalonOwner/SalonSettingsScreen';
import SalonOwnerStaffScreen from '../screens/SalonOwner/SalonOwnerStaffScreen';

// Import des écrans Barber
import BarberHomeScreen from '../screens/Barber/BarberHomeScreen';
import BarberBookingsScreen from '../screens/Barber/BarberBookingsScreen';
import BarberOnboardingScreen from '../screens/Barber/BarberOnboardingScreen';
import BarberPlanningScreen from '../screens/Barber/BarberPlanningScreen';
import BarberServicesScreen from '../screens/Barber/BarberServicesScreen';
import BarberHoursScreen from '../screens/Barber/BarberHoursScreen';
import BarberClientsScreen from '../screens/Barber/BarberClientsScreen';
import BarberSupportScreen from '../screens/Barber/BarberSupport';
import BarberReviewsScreen from '../screens/Barber/BarberReviewsScreen';
import BarberProfileScreen from '../screens/Barber/BarberProfileScreen';

const Stack = createStackNavigator();

/**
 * AuthStack - Navigation pour utilisateurs non authentifiés
 */
const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animationEnabled: true,
        gestureEnabled: false,
        cardStyle: { backgroundColor: '#FFFFFF' },
      }}
      initialRouteName="Welcome"
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen
        name="SalonDetail"
        component={SalonDetailScreen}
        options={{ gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
};

/**
 * AppStack - Navigation pour utilisateurs authentifiés
 */
const AppStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animationEnabled: true,
        gestureEnabled: false,
        cardStyle: { backgroundColor: '#FFFFFF' },
      }}
      initialRouteName="Home"
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen
        name="SalonDetail"
        component={SalonDetailScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonSearch"
        component={SalonSearchScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Helpuu"
        component={HelpScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Booking"
        component={BookingScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonOwnerHome"
        component={SalonOwnerHomeScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonOnboarding"
        component={SalonOnboardingScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonBookings"
        component={SalonBookingsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonServices"
        component={SalonServicesScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonHours"
        component={SalonHoursScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonClients"
        component={SalonClientsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonDetails"
        component={SalonDetailsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonReviews"
        component={SalonReviewsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonNotifications"
        component={SalonNotificationsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonSettings"
        component={SalonSettingsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="SalonOwnerStaff"
        component={SalonOwnerStaffScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberBookings"
        component={BarberBookingsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberOnboarding"
        component={BarberOnboardingScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberHome"
        component={BarberHomeScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberPlanning"
        component={BarberPlanningScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberServices"
        component={BarberServicesScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberHours"
        component={BarberHoursScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberClients"
        component={BarberClientsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberProfile"
        component={BarberProfileScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="BarberReviews"
        component={BarberReviewsScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Help"
        component={BarberSupportScreen}
        options={{ gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
};

/**
 * AppNavigator
 * Stack Navigator principal - Bascule entre Auth et App stacks
 */
const AppNavigator = ({ isAuthenticated }) => {
  return isAuthenticated ? <AppStack /> : <AuthStack />;
};

export default AppNavigator;
