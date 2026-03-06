/**
 * @format
 */

import {AppRegistry, LogBox} from 'react-native';
import {Buffer} from 'buffer';
global.Buffer = Buffer;

import App from './App';
import {name as appName} from './app.json';

LogBox.ignoreAllLogs();

AppRegistry.registerComponent(appName, () => App);
