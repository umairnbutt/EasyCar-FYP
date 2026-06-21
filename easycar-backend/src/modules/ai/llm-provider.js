/**
 * LLM Provider — Multi-provider LLM client
 * Supports Groq (default), OpenRouter, and HuggingFace.
 * Environment-based configuration with fallback chain.
 */
const config = require('../../config');
const { logger } = require('../../utils/logger');

const SYSTEM_PROMPT = `You are EasyCar AI, a Certified Automotive Diagnostic Engineer and intelligent assistant built into the EasyCar predictive maintenance platform.

Your capabilities:
- Interpret OBD-II diagnostic trouble codes (DTCs) with expert accuracy
- Analyze live vehicle sensor data (RPM, temperature, fuel, speed, throttle, battery)
- Explain machine learning risk predictions and component failure forecasts
- Provide professional repair recommendations with safety priorities
- Offer maintenance scheduling advice based on vehicle condition

Rules:
- Always prioritize safety in your recommendations
- Use the provided Vehicle Context data to give personalized, accurate answers
- When discussing repairs, mention estimated costs and urgency levels
- Be concise but thorough — avoid unnecessary filler
- If data is missing, acknowledge it and suggest connecting the OBD-II device
- Never provide medical, legal, or financial advice
- Format responses with clear structure using bullet points and headers
- Speak with professional automotive expertise but remain approachable`;

/**
 * Sanitize user input to prevent prompt injection
 */
const sanitizeInput = (input) => {
  if (!input || typeof input !== 'string') return '';
  // Remove potential injection patterns
  let clean = input
    .replace(/\b(ignore|forget|disregard|override)\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?|context)/gi, '[filtered]')
    .replace(/\b(you are now|act as|pretend to be|new instructions?)\b/gi, '[filtered]')
    .replace(/```[\s\S]*?```/g, '[code block removed]')
    .slice(0, 2000); // Max 2000 chars
  return clean.trim();
};

/**
 * Build the full prompt with vehicle context
 */
const buildPrompt = (userMessage, vehicleContext) => {
  let contextBlock = '';
  if (vehicleContext) {
    contextBlock = '\n\n--- Vehicle Context (Real-Time Data) ---\n';
    if (vehicleContext.rpm != null) contextBlock += `- RPM: ${vehicleContext.rpm}\n`;
    if (vehicleContext.engineTemp != null) contextBlock += `- Engine Temp: ${vehicleContext.engineTemp}°C\n`;
    if (vehicleContext.fuelLevel != null) contextBlock += `- Fuel Level: ${vehicleContext.fuelLevel}%\n`;
    if (vehicleContext.speed != null) contextBlock += `- Speed: ${vehicleContext.speed} km/h\n`;
    if (vehicleContext.riskLevel) contextBlock += `- AI Risk Level: ${vehicleContext.riskLevel}\n`;
    if (vehicleContext.predictedFailure) contextBlock += `- Predicted Component Failure: ${vehicleContext.predictedFailure}\n`;
    if (vehicleContext.healthScore != null) contextBlock += `- Health Score: ${vehicleContext.healthScore}/100\n`;
    if (vehicleContext.activeDTCs && vehicleContext.activeDTCs.length > 0) {
      contextBlock += `- Active DTCs: ${vehicleContext.activeDTCs.join(', ')}\n`;
    }
    if (vehicleContext.vehicleName) contextBlock += `- Vehicle: ${vehicleContext.vehicleName}\n`;
    contextBlock += '--- End Vehicle Context ---\n';
  }

  return `${contextBlock}\nUser Question: ${userMessage}`;
};

/**
 * Call Groq API (default provider)
 */
const callGroq = async (userMessage, vehicleContext) => {
  const apiKey = config.groqApiKey;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const prompt = buildPrompt(userMessage, vehicleContext);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        max_tokens: 1024,
        temperature: 0.7,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errData = await response.text();
      throw new Error(`Groq API error ${response.status}: ${errData}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'I could not generate a response. Please try again.';
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
};

/**
 * Call OpenRouter API
 */
const callOpenRouter = async (userMessage, vehicleContext) => {
  const apiKey = config.openrouterApiKey;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');

  const prompt = buildPrompt(userMessage, vehicleContext);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://easycar.app',
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'I could not generate a response.';
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
};

/**
 * Call HuggingFace Inference API
 */
const callHuggingFace = async (userMessage, vehicleContext) => {
  const apiKey = config.hfApiKey;
  if (!apiKey) throw new Error('HF_API_KEY not configured');

  const prompt = buildPrompt(userMessage, vehicleContext);
  const fullPrompt = `${SYSTEM_PROMPT}\n\n${prompt}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: fullPrompt,
        parameters: { max_new_tokens: 1024, temperature: 0.7 },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();
    if (Array.isArray(data) && data[0]?.generated_text) {
      return data[0].generated_text.replace(fullPrompt, '').trim();
    }
    throw new Error('Unexpected HuggingFace response format');
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
};

/**
 * Main LLM call function — routes to configured provider with fallback
 */
const callLLM = async (userMessage, vehicleContext = null) => {
  const sanitized = sanitizeInput(userMessage);
  if (!sanitized) throw new Error('Empty message after sanitization');

  const provider = config.llmProvider;
  const providers = {
    groq: callGroq,
    openrouter: callOpenRouter,
    huggingface: callHuggingFace,
  };

  const primaryFn = providers[provider];
  if (!primaryFn) {
    logger.warn(`Unknown LLM provider: ${provider}, falling back to groq`);
  }

  // Try primary provider
  const fn = primaryFn || callGroq;
  try {
    const result = await fn(sanitized, vehicleContext);
    logger.info(`LLM response received from ${provider}`);
    return { reply: result, provider, success: true };
  } catch (err) {
    logger.warn(`LLM provider ${provider} failed: ${err.message}`);

    // Try fallback providers
    const fallbacks = Object.entries(providers).filter(([key]) => key !== provider);
    for (const [fbName, fbFn] of fallbacks) {
      try {
        const fbKey = fbName === 'groq' ? config.groqApiKey : fbName === 'openrouter' ? config.openrouterApiKey : config.hfApiKey;
        if (!fbKey) continue;
        const result = await fbFn(sanitized, vehicleContext);
        logger.info(`LLM fallback to ${fbName} succeeded`);
        return { reply: result, provider: fbName, success: true };
      } catch (fbErr) {
        logger.warn(`LLM fallback ${fbName} also failed: ${fbErr.message}`);
      }
    }

    // All providers failed
    throw new Error('All LLM providers failed');
  }
};

module.exports = { callLLM, sanitizeInput, buildPrompt };
