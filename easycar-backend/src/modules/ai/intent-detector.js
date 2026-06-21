/**
 * Intent Detector
 * Classifies user chat messages into intent categories for routing.
 */

const DTC_PATTERN = /[PBCU][0-9]{4}/i;

const INTENT_KEYWORDS = {
  dtc_query: ['dtc', 'error code', 'trouble code', 'p0', 'p1', 'b0', 'c0', 'u0', 'check engine', 'engine light', 'warning light', 'fault code', 'obd code', 'diagnostic code'],
  live_data: ['rpm', 'temperature', 'temp', 'fuel level', 'speed', 'throttle', 'battery', 'voltage', 'live', 'real-time', 'realtime', 'current reading', 'sensor', 'live data', 'engine data'],
  risk_query: ['risk', 'prediction', 'predict', 'failure', 'health score', 'health', 'maintenance', 'forecast', 'prognosis', 'ai analysis', 'ml', 'machine learning', 'what will fail', 'when will', 'how long'],
  greeting: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'howdy', 'greetings', 'sup', 'what can you do', 'help'],
};

/**
 * Detect the intent of a user message.
 * Returns: 'dtc_query' | 'live_data' | 'risk_query' | 'general_automotive' | 'greeting' | 'unknown'
 */
const detectIntent = (message) => {
  if (!message || typeof message !== 'string') return 'unknown';

  const lower = message.toLowerCase().trim();

  // Check for DTC code pattern first (highest priority)
  if (DTC_PATTERN.test(message)) return 'dtc_query';

  // Check keyword matches
  for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) return intent;
    }
  }

  // Automotive knowledge keywords
  const autoKeywords = ['car', 'vehicle', 'engine', 'brake', 'tire', 'oil', 'transmission', 'coolant', 'radiator', 'exhaust', 'alternator', 'spark plug', 'filter', 'suspension', 'steering', 'gasket', 'timing', 'turbo', 'catalytic', 'muffler', 'clutch', 'differential', 'axle', 'bearing', 'piston', 'cylinder', 'valve', 'camshaft', 'crankshaft', 'injector'];
  for (const keyword of autoKeywords) {
    if (lower.includes(keyword)) return 'general_automotive';
  }

  return 'general_automotive';
};

/**
 * Extract DTC codes from a message
 */
const extractDTCCodes = (message) => {
  if (!message) return [];
  const matches = message.match(/[PBCU][0-9]{4}/gi);
  return matches ? [...new Set(matches.map((m) => m.toUpperCase()))] : [];
};

module.exports = { detectIntent, extractDTCCodes };
