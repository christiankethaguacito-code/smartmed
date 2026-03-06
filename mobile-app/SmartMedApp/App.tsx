import React, {useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createStackNavigator} from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {Provider as PaperProvider} from 'react-native-paper';
import {LogBox} from 'react-native';
import DeviceCompatibility from './src/utils/DeviceCompatibility';
import {LoggerService} from './src/services/LoggerService';
import {AppProvider} from './src/context/AppContext';
import {ToastContainer} from './src/components/Toast';

// Suppress known third-party library warnings
LogBox.ignoreLogs([
  'new NativeEventEmitter',
  'EventEmitter.removeListener',
]);

// Screens
import HomeScreen from './src/screens/HomeScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AddScheduleScreen from './src/screens/AddScheduleScreen';
import DeviceConnectionScreen from './src/screens/DeviceConnectionScreen';
import {LoggerScreen} from './src/screens/LoggerScreen';
import DeveloperScreen from './src/screens/DeveloperScreen';
import AboutTeamScreen from './src/screens/AboutTeamScreen';
import CalibrationScreen from './src/screens/CalibrationScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = 'home';
          } else if (route.name === 'Schedule') {
            iconName = 'schedule';
          } else if (route.name === 'Settings') {
            iconName = 'settings';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function App(): React.JSX.Element {
  useEffect(() => {
    // Initialize device compatibility system
    DeviceCompatibility.initialize().then(() => {
      const caps = DeviceCompatibility.getCapabilities();
      LoggerService.info('Device capabilities initialized', {
        isLowEnd: caps.isLowEnd,
        memory: caps.hasLowMemory ? 'Low' : 'Normal',
        animations: caps.shouldReduceAnimations ? 'Reduced' : 'Full',
      });
    });
  }, []);

  return (
    <AppProvider>
      <PaperProvider>
        <NavigationContainer>
          <Stack.Navigator>
            <Stack.Screen
              name="Main"
              component={TabNavigator}
              options={{headerShown: false}}
            />
            <Stack.Screen
              name="AddSchedule"
              component={AddScheduleScreen}
              options={{title: 'Add Medication Schedule'}}
            />
            <Stack.Screen
              name="DeviceConnection"
              component={DeviceConnectionScreen}
              options={{title: 'Connect to Device'}}
            />
            <Stack.Screen
              name="Logger"
              component={LoggerScreen}
              options={{headerShown: false}}
            />
            <Stack.Screen
              name="Developer"
              component={DeveloperScreen}
              options={{title: 'Developer Options'}}
            />
            <Stack.Screen
              name="AboutTeam"
              component={AboutTeamScreen}
              options={{headerShown: false}}
            />
            <Stack.Screen
              name="Calibration"
              component={CalibrationScreen}
              options={{title: 'Servo Calibration'}}
            />
          </Stack.Navigator>
          <ToastContainer />
        </NavigationContainer>
      </PaperProvider>
    </AppProvider>
  );
}

export default App;
