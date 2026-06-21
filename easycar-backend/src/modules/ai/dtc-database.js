/**
 * DTC (Diagnostic Trouble Code) Database
 * Professional mapping of OBD-II codes to descriptions, severity, and repair info.
 */
const DTC_DATABASE = {
  // Powertrain - Fuel/Air Metering
  P0100: { desc: 'Mass Air Flow Circuit Malfunction', severity: 'warning', system: 'Fuel System', causes: ['Dirty MAF sensor', 'Wiring issues'], repair: 'Clean or replace MAF sensor', cost: '$100-$400', safety: 'low' },
  P0101: { desc: 'Mass Air Flow Circuit Range/Performance', severity: 'warning', system: 'Fuel System', causes: ['Dirty MAF sensor', 'Air leak'], repair: 'Clean MAF sensor, check for air leaks', cost: '$100-$300', safety: 'low' },
  P0102: { desc: 'Mass Air Flow Circuit Low Input', severity: 'warning', system: 'Fuel System', causes: ['Faulty MAF sensor', 'Wiring short'], repair: 'Replace MAF sensor', cost: '$150-$400', safety: 'low' },
  P0110: { desc: 'Intake Air Temperature Circuit Malfunction', severity: 'info', system: 'Fuel System', causes: ['Faulty IAT sensor', 'Poor connection'], repair: 'Replace IAT sensor', cost: '$50-$150', safety: 'low' },
  P0115: { desc: 'Engine Coolant Temperature Circuit Malfunction', severity: 'warning', system: 'Cooling System', causes: ['Faulty ECT sensor', 'Wiring issue'], repair: 'Replace ECT sensor', cost: '$50-$200', safety: 'medium' },
  P0116: { desc: 'Engine Coolant Temp Circuit Range/Performance', severity: 'warning', system: 'Cooling System', causes: ['Stuck thermostat', 'Faulty sensor'], repair: 'Replace thermostat or ECT sensor', cost: '$100-$300', safety: 'medium' },
  P0117: { desc: 'Engine Coolant Temperature Circuit Low', severity: 'warning', system: 'Cooling System', causes: ['Short circuit', 'Faulty sensor'], repair: 'Check wiring, replace sensor', cost: '$50-$200', safety: 'medium' },
  P0120: { desc: 'Throttle Position Sensor Circuit Malfunction', severity: 'critical', system: 'Fuel System', causes: ['Faulty TPS', 'Wiring damage'], repair: 'Replace TPS', cost: '$100-$300', safety: 'high' },
  P0121: { desc: 'Throttle Position Sensor Range/Performance', severity: 'warning', system: 'Fuel System', causes: ['Worn TPS', 'Carbon buildup'], repair: 'Clean throttle body or replace TPS', cost: '$100-$350', safety: 'medium' },
  P0128: { desc: 'Coolant Thermostat Below Thermostat Regulating Temp', severity: 'warning', system: 'Cooling System', causes: ['Stuck open thermostat', 'Low coolant'], repair: 'Replace thermostat', cost: '$150-$300', safety: 'medium' },
  P0130: { desc: 'O2 Sensor Circuit Malfunction (Bank 1 Sensor 1)', severity: 'warning', system: 'Fuel System', causes: ['Faulty O2 sensor', 'Exhaust leak'], repair: 'Replace O2 sensor', cost: '$150-$300', safety: 'low' },
  P0131: { desc: 'O2 Sensor Circuit Low Voltage (Bank 1 Sensor 1)', severity: 'warning', system: 'Fuel System', causes: ['Lean condition', 'Faulty sensor'], repair: 'Check for vacuum leaks, replace sensor', cost: '$100-$300', safety: 'low' },
  P0133: { desc: 'O2 Sensor Circuit Slow Response (Bank 1 Sensor 1)', severity: 'info', system: 'Fuel System', causes: ['Aging sensor', 'Fuel quality'], repair: 'Replace O2 sensor', cost: '$100-$250', safety: 'low' },
  P0171: { desc: 'System Too Lean (Bank 1)', severity: 'critical', system: 'Fuel System', causes: ['Vacuum leak', 'Weak fuel pump', 'Dirty injectors'], repair: 'Check vacuum lines, fuel pressure, clean injectors', cost: '$100-$500', safety: 'medium' },
  P0172: { desc: 'System Too Rich (Bank 1)', severity: 'warning', system: 'Fuel System', causes: ['Leaking injector', 'Faulty MAF', 'High fuel pressure'], repair: 'Check injectors, MAF sensor, fuel pressure regulator', cost: '$100-$500', safety: 'medium' },
  P0174: { desc: 'System Too Lean (Bank 2)', severity: 'critical', system: 'Fuel System', causes: ['Vacuum leak', 'Intake gasket leak'], repair: 'Inspect intake, check for leaks', cost: '$150-$600', safety: 'medium' },
  P0175: { desc: 'System Too Rich (Bank 2)', severity: 'warning', system: 'Fuel System', causes: ['Leaking injector', 'Faulty sensor'], repair: 'Check injectors and fuel system', cost: '$150-$500', safety: 'medium' },
  // Ignition System
  P0300: { desc: 'Random/Multiple Cylinder Misfire Detected', severity: 'critical', system: 'Ignition System', causes: ['Worn spark plugs', 'Faulty coils', 'Vacuum leak'], repair: 'Replace spark plugs and ignition coils', cost: '$200-$800', safety: 'high' },
  P0301: { desc: 'Cylinder 1 Misfire Detected', severity: 'critical', system: 'Ignition System', causes: ['Bad spark plug', 'Faulty coil pack'], repair: 'Replace spark plug/coil for cyl 1', cost: '$100-$400', safety: 'high' },
  P0302: { desc: 'Cylinder 2 Misfire Detected', severity: 'critical', system: 'Ignition System', causes: ['Bad spark plug', 'Faulty coil pack'], repair: 'Replace spark plug/coil for cyl 2', cost: '$100-$400', safety: 'high' },
  P0303: { desc: 'Cylinder 3 Misfire Detected', severity: 'critical', system: 'Ignition System', causes: ['Bad spark plug', 'Faulty coil pack'], repair: 'Replace spark plug/coil for cyl 3', cost: '$100-$400', safety: 'high' },
  P0304: { desc: 'Cylinder 4 Misfire Detected', severity: 'critical', system: 'Ignition System', causes: ['Bad spark plug', 'Faulty coil pack'], repair: 'Replace spark plug/coil for cyl 4', cost: '$100-$400', safety: 'high' },
  P0325: { desc: 'Knock Sensor 1 Circuit Malfunction', severity: 'warning', system: 'Ignition System', causes: ['Faulty knock sensor', 'Wiring issue'], repair: 'Replace knock sensor', cost: '$150-$350', safety: 'medium' },
  P0335: { desc: 'Crankshaft Position Sensor Circuit Malfunction', severity: 'critical', system: 'Ignition System', causes: ['Faulty CKP sensor', 'Damaged reluctor ring'], repair: 'Replace crankshaft position sensor', cost: '$100-$300', safety: 'high' },
  P0340: { desc: 'Camshaft Position Sensor Circuit Malfunction', severity: 'critical', system: 'Ignition System', causes: ['Faulty CMP sensor', 'Timing chain issue'], repair: 'Replace camshaft position sensor', cost: '$100-$300', safety: 'high' },
  // Emission Controls
  P0400: { desc: 'Exhaust Gas Recirculation Flow Malfunction', severity: 'warning', system: 'Engine', causes: ['Clogged EGR valve', 'Carbon buildup'], repair: 'Clean or replace EGR valve', cost: '$200-$500', safety: 'low' },
  P0401: { desc: 'Exhaust Gas Recirculation Flow Insufficient', severity: 'warning', system: 'Engine', causes: ['Clogged EGR passages', 'Faulty valve'], repair: 'Clean EGR passages, replace valve', cost: '$200-$500', safety: 'low' },
  P0420: { desc: 'Catalyst System Efficiency Below Threshold (Bank 1)', severity: 'warning', system: 'Engine', causes: ['Worn catalytic converter', 'Exhaust leak', 'Bad O2 sensor'], repair: 'Replace catalytic converter or O2 sensor', cost: '$500-$2500', safety: 'low' },
  P0430: { desc: 'Catalyst System Efficiency Below Threshold (Bank 2)', severity: 'warning', system: 'Engine', causes: ['Worn catalytic converter'], repair: 'Replace catalytic converter', cost: '$500-$2500', safety: 'low' },
  P0440: { desc: 'Evaporative Emission Control System Malfunction', severity: 'info', system: 'Fuel System', causes: ['Loose gas cap', 'EVAP leak'], repair: 'Tighten or replace gas cap', cost: '$10-$200', safety: 'low' },
  P0441: { desc: 'EVAP System Incorrect Purge Flow', severity: 'info', system: 'Fuel System', causes: ['Faulty purge valve', 'Vacuum leak'], repair: 'Replace purge valve', cost: '$50-$200', safety: 'low' },
  P0442: { desc: 'EVAP System Leak Detected (Small Leak)', severity: 'info', system: 'Fuel System', causes: ['Loose gas cap', 'Cracked hose'], repair: 'Tighten gas cap, inspect EVAP hoses', cost: '$10-$200', safety: 'low' },
  P0446: { desc: 'EVAP Vent Control Circuit Malfunction', severity: 'info', system: 'Fuel System', causes: ['Faulty vent valve', 'Blocked vent'], repair: 'Replace vent valve', cost: '$50-$200', safety: 'low' },
  P0455: { desc: 'EVAP System Leak Detected (Large Leak)', severity: 'warning', system: 'Fuel System', causes: ['Missing gas cap', 'Major EVAP leak'], repair: 'Replace gas cap, inspect entire EVAP system', cost: '$10-$400', safety: 'low' },
  // Speed/Idle Control
  P0500: { desc: 'Vehicle Speed Sensor Malfunction', severity: 'warning', system: 'Transmission', causes: ['Faulty VSS', 'Wiring damage'], repair: 'Replace vehicle speed sensor', cost: '$100-$300', safety: 'medium' },
  P0505: { desc: 'Idle Control System Malfunction', severity: 'warning', system: 'Engine', causes: ['Dirty IAC valve', 'Vacuum leak'], repair: 'Clean or replace IAC valve', cost: '$100-$300', safety: 'low' },
  P0507: { desc: 'Idle Control System RPM Higher Than Expected', severity: 'warning', system: 'Engine', causes: ['Vacuum leak', 'Dirty throttle body'], repair: 'Check for vacuum leaks, clean throttle body', cost: '$50-$300', safety: 'low' },
  // Transmission
  P0700: { desc: 'Transmission Control System Malfunction', severity: 'critical', system: 'Transmission', causes: ['TCM failure', 'Wiring issue'], repair: 'Diagnose transmission control module', cost: '$500-$2000', safety: 'high' },
  P0715: { desc: 'Input/Turbine Speed Sensor Circuit Malfunction', severity: 'warning', system: 'Transmission', causes: ['Faulty sensor', 'Low fluid'], repair: 'Replace speed sensor, check fluid', cost: '$150-$400', safety: 'medium' },
  P0720: { desc: 'Output Speed Sensor Circuit Malfunction', severity: 'warning', system: 'Transmission', causes: ['Faulty sensor', 'Wiring damage'], repair: 'Replace output speed sensor', cost: '$150-$400', safety: 'medium' },
  P0730: { desc: 'Incorrect Gear Ratio', severity: 'critical', system: 'Transmission', causes: ['Internal transmission failure', 'Low fluid'], repair: 'Transmission service or rebuild', cost: '$1000-$4000', safety: 'high' },
  P0740: { desc: 'Torque Converter Clutch Circuit Malfunction', severity: 'warning', system: 'Transmission', causes: ['Faulty solenoid', 'Wiring issue'], repair: 'Replace TCC solenoid', cost: '$200-$600', safety: 'medium' },
  P0750: { desc: 'Shift Solenoid A Malfunction', severity: 'warning', system: 'Transmission', causes: ['Faulty solenoid', 'Dirty fluid'], repair: 'Replace shift solenoid, flush fluid', cost: '$200-$600', safety: 'medium' },
  // Body
  B0001: { desc: 'Driver Frontal Stage 1 Deployment Control', severity: 'critical', system: 'Safety', causes: ['Airbag system fault'], repair: 'Diagnose airbag system immediately', cost: '$200-$1000', safety: 'critical' },
  B0100: { desc: 'Electronic Frontal Sensor 1 Malfunction', severity: 'critical', system: 'Safety', causes: ['Faulty crash sensor'], repair: 'Replace frontal crash sensor', cost: '$200-$500', safety: 'critical' },
  // Chassis
  C0035: { desc: 'Left Front Wheel Speed Circuit Malfunction', severity: 'warning', system: 'Brakes', causes: ['Faulty ABS sensor', 'Damaged tone ring'], repair: 'Replace ABS wheel speed sensor', cost: '$100-$300', safety: 'medium' },
  C0040: { desc: 'Right Front Wheel Speed Circuit Malfunction', severity: 'warning', system: 'Brakes', causes: ['Faulty ABS sensor'], repair: 'Replace ABS wheel speed sensor', cost: '$100-$300', safety: 'medium' },
  C0050: { desc: 'Rear Wheel Speed Sensor Malfunction', severity: 'warning', system: 'Brakes', causes: ['Faulty sensor', 'Wiring'], repair: 'Replace rear ABS sensor', cost: '$100-$300', safety: 'medium' },
  // Network Communication
  U0100: { desc: 'Lost Communication with ECM/PCM', severity: 'critical', system: 'Engine', causes: ['CAN bus failure', 'ECM failure'], repair: 'Check CAN bus wiring, diagnose ECM', cost: '$200-$2000', safety: 'high' },
  U0101: { desc: 'Lost Communication with TCM', severity: 'critical', system: 'Transmission', causes: ['CAN bus issue', 'TCM failure'], repair: 'Check communication bus, diagnose TCM', cost: '$200-$1500', safety: 'high' },
  U0121: { desc: 'Lost Communication with ABS', severity: 'critical', system: 'Brakes', causes: ['ABS module failure', 'Wiring'], repair: 'Diagnose ABS module and wiring', cost: '$300-$1500', safety: 'critical' },
  U0140: { desc: 'Lost Communication with BCM', severity: 'warning', system: 'Electrical', causes: ['BCM failure', 'Wiring issue'], repair: 'Check BCM wiring and module', cost: '$200-$800', safety: 'medium' },
};

/**
 * Lookup a DTC code and return its information.
 * Returns null if code is unknown.
 */
const lookupDTC = (code) => {
  const upper = (code || '').toUpperCase().trim();
  if (DTC_DATABASE[upper]) {
    return { code: upper, ...DTC_DATABASE[upper] };
  }
  // Try to classify unknown codes by prefix
  const prefix = upper.charAt(0);
  const systemMap = { P: 'Powertrain', B: 'Body', C: 'Chassis', U: 'Network' };
  return {
    code: upper,
    desc: `Unknown ${systemMap[prefix] || 'Diagnostic'} Trouble Code`,
    severity: 'warning',
    system: systemMap[prefix] || 'Unknown',
    causes: ['Code not in database — professional diagnosis recommended'],
    repair: 'Visit a certified mechanic for detailed diagnosis',
    cost: 'Varies',
    safety: 'unknown',
  };
};

/**
 * Get all codes for a specific system
 */
const getCodesBySystem = (system) => {
  return Object.entries(DTC_DATABASE)
    .filter(([, info]) => info.system === system)
    .map(([code, info]) => ({ code, ...info }));
};

module.exports = { DTC_DATABASE, lookupDTC, getCodesBySystem };
