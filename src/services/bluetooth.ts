/**
 * Bluetooth OBD-II Service (Legacy Proxy)
 * Proxies calls to the new OBDManager abstraction layer to maintain backward compatibility.
 */
import { obdManager } from './obd';

export const bluetoothService = obdManager;
export default bluetoothService;
