import { Buffer } from 'buffer';
import 'react-native-get-random-values';

(global as any).Buffer = Buffer;

if (typeof (global as any).process === 'undefined') {
  (global as any).process = require('process');
}
