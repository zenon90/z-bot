import __req0 from '../config.js';
const { colors } = __req0;
import crypto from 'crypto';

const logger = {
    success(message) {
        console.log(colors.success + '✓ ' + message + colors.reset);
    },
    
    error(message, error = 'خطأ غير معروف') {
        console.error(colors.error + '✗ ' + message + (error ? ': ' + error : '') + colors.reset);
    },
    
    info(message) {
        console.info(colors.info + 'ℹ ' + message + colors.reset);
    },
    
    warn(message) {
        console.warn(colors.warn + '⚠ ' + message + colors.reset);
    }
};

export default logger;
