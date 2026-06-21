/**
 * AI Image Provider Service — Vehicle Customization Engine
 * 
 * Abstraction layer for AI image generation providers.
 * Primary: Pollinations.ai (free, no API key)
 * Fallback: HuggingFace Inference API (free tier)
 * Future: OpenAI DALL-E, Stability AI
 * 
 * Provider can be swapped by changing AI_IMAGE_PROVIDER in .env
 */
const https = require('https');
const http = require('http');
const config = require('../../config');
const { uploadToCloudinary } = require('../../middleware/upload');

// ─── Prompt Engineering ──────────────────────────────────────────────────────

/**
 * Build a high-quality automotive-specific prompt for AI generation
 */
const buildAutomotivePrompt = (userPrompt, vehicleInfo = {}, modificationType = 'text') => {
  const vehicleDesc = [vehicleInfo.year, vehicleInfo.make, vehicleInfo.model]
    .filter(Boolean)
    .join(' ');

  const vehicleContext = vehicleDesc
    ? `a ${vehicleDesc}${vehicleInfo.color ? ` in ${vehicleInfo.color}` : ''}`
    : 'a modern car';

  // Core quality directives for photorealistic automotive rendering
  const qualityPrefix = 'Ultra-realistic photograph, professional automotive photography, studio lighting, high resolution, 8K, photorealistic rendering';
  const qualitySuffix = 'sharp focus, natural shadows, realistic reflections, professional car photography style, showroom quality, no watermarks, no text overlays';

  switch (modificationType) {
    case 'part_replacement':
      return `${qualityPrefix}, ${vehicleContext} with ${userPrompt}. The modification looks factory-installed, seamlessly integrated, matching the car's design language. ${qualitySuffix}`;

    case 'multi_modification':
      return `${qualityPrefix}, ${vehicleContext} with the following custom modifications: ${userPrompt}. All modifications look professionally installed and cohesive. ${qualitySuffix}`;

    case 'text':
    default:
      return `${qualityPrefix}, ${vehicleContext}, ${userPrompt}. The result looks like a real professional photograph of the actual modified car. ${qualitySuffix}`;
  }
};

/**
 * Build prompt for AI recommendations
 */
const buildRecommendationPrompt = (vehicleInfo) => {
  const vehicleDesc = [vehicleInfo.year, vehicleInfo.make, vehicleInfo.model]
    .filter(Boolean)
    .join(' ') || 'a modern sedan';

  return `Suggest 6 specific visual customization modifications for ${vehicleDesc}. 
For each suggestion provide: category (exterior/interior/performance), type (e.g. paint, wheels, spoiler), 
description (specific modification), and estimated_cost_pkr (number in Pakistani Rupees).
Return ONLY valid JSON array, no markdown, no explanation.
Example format: [{"category":"exterior","type":"paint","description":"Metallic midnight blue pearl paint with clear coat","estimated_cost_pkr":85000}]`;
};

// ─── URL/Buffer Helpers ──────────────────────────────────────────────────────

/**
 * Download image from URL and return as Buffer
 */
const downloadImageBuffer = (url, timeoutMs = 120000) => {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const timer = setTimeout(() => reject(new Error('Image download timed out')), timeoutMs);

    protocol.get(url, { headers: { 'User-Agent': 'EasyCar/5.0' } }, (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        clearTimeout(timer);
        return downloadImageBuffer(res.headers.location, timeoutMs).then(resolve).catch(reject);
      }

      if (res.statusCode !== 200) {
        clearTimeout(timer);
        return reject(new Error(`Download failed with status ${res.statusCode}`));
      }

      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        clearTimeout(timer);
        resolve(Buffer.concat(chunks));
      });
      res.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    }).on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
};

// ─── Pollinations Provider ───────────────────────────────────────────────────

const PollinationsProvider = {
  name: 'pollinations',

  /**
   * Generate image via Pollinations.ai
   * Completely free — no API key needed
   * URL pattern: https://image.pollinations.ai/prompt/{text}?width=W&height=H&seed=S&nologo=true&model=flux
   */
  async generate(prompt, options = {}) {
    const {
      width = 1024,
      height = 768,
      seed = Math.floor(Math.random() * 999999),
      model = 'flux',
    } = options;

    const encodedPrompt = encodeURIComponent(prompt);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=${model}&enhance=true`;

    console.log(`[AI-Provider] Pollinations generating (seed=${seed}, model=${model})...`);
    const startTime = Date.now();

    try {
      // Download the generated image
      const buffer = await downloadImageBuffer(imageUrl, 180000); // 3 min timeout for generation
      const elapsed = Date.now() - startTime;
      console.log(`[AI-Provider] Pollinations image received (${(buffer.length / 1024).toFixed(0)}KB, ${elapsed}ms)`);

      // Upload to Cloudinary for permanent storage
      const cloudResult = await uploadToCloudinary(
        buffer,
        'easycar/customization',
        `cust_${Date.now()}_${seed}`
      );

      return {
        success: true,
        url: cloudResult.url,
        publicId: cloudResult.publicId,
        provider: 'pollinations',
        processingTimeMs: elapsed,
        seed,
      };
    } catch (error) {
      console.error(`[AI-Provider] Pollinations error:`, error.message);
      return {
        success: false,
        error: error.message,
        provider: 'pollinations',
        processingTimeMs: Date.now() - startTime,
      };
    }
  },
};

// ─── HuggingFace Provider (Fallback) ─────────────────────────────────────────

const HuggingFaceProvider = {
  name: 'huggingface',

  /**
   * Generate via HuggingFace Inference API (free tier)
   * Uses Stable Diffusion XL model
   */
  async generate(prompt, options = {}) {
    const apiKey = config.hfApiKey;
    if (!apiKey) {
      return { success: false, error: 'HuggingFace API key not configured', provider: 'huggingface' };
    }

    // Using FLUX.1-schnell as it is currently supported and highly performant on HF free tier
    const model = 'black-forest-labs/FLUX.1-schnell';
    // Use the newer router API to bypass local ISP DNS resolution issues
    const url = `https://router.huggingface.co/hf-inference/models/${model}`;
    const startTime = Date.now();

    console.log(`[AI-Provider] HuggingFace generating with ${model}...`);

    try {
      const payload = JSON.stringify({
        inputs: prompt,
        parameters: {
          width: options.width || 1024,
          height: options.height || 768,
          num_inference_steps: 30,
          guidance_scale: 7.5,
        },
      });

      const maxRetries = 3;
      let buffer = null;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          buffer = await new Promise((resolve, reject) => {
            const req = https.request(url, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              },
              timeout: 120000,
            }, (res) => {
              if (res.statusCode === 503) {
                // Read body to prevent memory leaks and get estimated time
                const chunks = [];
                res.on('data', c => chunks.push(c));
                res.on('end', () => {
                  try {
                    const body = JSON.parse(Buffer.concat(chunks).toString());
                    const waitTime = body.estimated_time || 20;
                    reject({ status: 503, message: 'Model is loading', waitTime });
                  } catch (e) {
                    reject({ status: 503, message: 'Model is loading', waitTime: 20 });
                  }
                });
                return;
              }
              if (res.statusCode !== 200) {
                const chunks = [];
                res.on('data', c => chunks.push(c));
                res.on('end', () => {
                  const body = Buffer.concat(chunks).toString();
                  reject(new Error(`HF API error ${res.statusCode}: ${body.slice(0, 200)}`));
                });
                return;
              }
              const chunks = [];
              res.on('data', c => chunks.push(c));
              res.on('end', () => resolve(Buffer.concat(chunks)));
              res.on('error', reject);
            });
            req.on('error', reject);
            req.on('timeout', () => { req.destroy(); reject(new Error('HuggingFace request timed out')); });
            req.write(payload);
            req.end();
          });
          break; // Success, exit retry loop
        } catch (err) {
          if (err.status === 503 && attempt < maxRetries) {
            const waitMs = Math.min((err.waitTime * 1000) || 10000, 30000); // Cap wait to 30s max per retry
            console.log(`[AI-Provider] Model loading, waiting ${waitMs/1000}s before attempt ${attempt + 1}...`);
            await new Promise(r => setTimeout(r, waitMs));
          } else {
            throw err instanceof Error ? err : new Error(err.message || 'Unknown error');
          }
        }
      }

      const elapsed = Date.now() - startTime;
      console.log(`[AI-Provider] HuggingFace image received (${(buffer.length / 1024).toFixed(0)}KB, ${elapsed}ms)`);

      // Upload to Cloudinary
      const cloudResult = await uploadToCloudinary(
        buffer,
        'easycar/customization',
        `cust_hf_${Date.now()}`
      );

      return {
        success: true,
        url: cloudResult.url,
        publicId: cloudResult.publicId,
        provider: 'huggingface',
        processingTimeMs: elapsed,
      };
    } catch (error) {
      console.error(`[AI-Provider] HuggingFace error:`, error.message);
      return {
        success: false,
        error: error.message,
        provider: 'huggingface',
        processingTimeMs: Date.now() - startTime,
      };
    }
  },
};

// ─── OpenAI Provider (Future — Paid) ─────────────────────────────────────────

const OpenAIProvider = {
  name: 'openai',

  async generate(prompt, options = {}) {
    const apiKey = config.openaiApiKey;
    if (!apiKey) {
      return { success: false, error: 'OpenAI API key not configured', provider: 'openai' };
    }

    const startTime = Date.now();
    console.log(`[AI-Provider] OpenAI DALL-E generating...`);

    try {
      const payload = JSON.stringify({
        model: 'dall-e-3',
        prompt: prompt,
        n: 1,
        size: options.size || '1024x1024',
        quality: 'hd',
        style: 'natural',
      });

      const result = await new Promise((resolve, reject) => {
        const req = https.request('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
          timeout: 120000,
        }, (res) => {
          const chunks = [];
          res.on('data', c => chunks.push(c));
          res.on('end', () => {
            const body = JSON.parse(Buffer.concat(chunks).toString());
            if (res.statusCode !== 200) {
              reject(new Error(body.error?.message || `OpenAI error ${res.statusCode}`));
            } else {
              resolve(body);
            }
          });
          res.on('error', reject);
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('OpenAI request timed out')); });
        req.write(payload);
        req.end();
      });

      const imageUrl = result.data[0].url;
      const buffer = await downloadImageBuffer(imageUrl);
      const elapsed = Date.now() - startTime;

      const cloudResult = await uploadToCloudinary(
        buffer,
        'easycar/customization',
        `cust_oai_${Date.now()}`
      );

      return {
        success: true,
        url: cloudResult.url,
        publicId: cloudResult.publicId,
        provider: 'openai',
        processingTimeMs: elapsed,
      };
    } catch (error) {
      console.error(`[AI-Provider] OpenAI error:`, error.message);
      return {
        success: false,
        error: error.message,
        provider: 'openai',
        processingTimeMs: Date.now() - startTime,
      };
    }
  },
};

// ─── Provider Factory ────────────────────────────────────────────────────────

const providers = {
  pollinations: PollinationsProvider,
  huggingface: HuggingFaceProvider,
  openai: OpenAIProvider,
};

/**
 * Get the configured AI provider
 */
const getProvider = (providerName = null) => {
  const name = providerName || config.aiImageProvider || 'pollinations';
  const provider = providers[name];
  if (!provider) {
    console.warn(`[AI-Provider] Unknown provider "${name}", falling back to pollinations`);
    return PollinationsProvider;
  }
  return provider;
};

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Generate a customized vehicle image
 * @param {string} userPrompt - User's modification description
 * @param {object} vehicleInfo - { make, model, year, color }
 * @param {string} modificationType - 'text' | 'part_replacement' | 'multi_modification'
 * @param {object} options - { width, height, seed, provider }
 * @returns {Promise<{success, url, publicId, provider, processingTimeMs}>}
 */
const generateCustomization = async (userPrompt, vehicleInfo = {}, modificationType = 'text', options = {}) => {
  const fullPrompt = buildAutomotivePrompt(userPrompt, vehicleInfo, modificationType);
  console.log(`[AI-Provider] Full prompt (${fullPrompt.length} chars): ${fullPrompt.slice(0, 150)}...`);

  const provider = getProvider(options.provider);
  let result = await provider.generate(fullPrompt, options);

  if (!result.success && provider.name !== 'pollinations') {
    console.error(`[AI-Provider] Primary provider (${provider.name}) failed with error:`, result.error);
    // Removed automatic fallback to Pollinations to strictly enforce the selected provider
  }

  return result;
};

/**
 * Generate part replacement visualization
 * @param {string} vehicleImageUrl - URL of the original vehicle image
 * @param {string} partDescription - Description of the replacement part
 * @param {object} vehicleInfo - Vehicle details
 * @param {object} options - Generation options
 */
const generatePartReplacement = async (vehicleImageUrl, partDescription, vehicleInfo = {}, options = {}) => {
  // For part replacement, we enhance the prompt with specific instructions
  const enhancedPrompt = `Replace/install the following part on the vehicle: ${partDescription}. 
The new part should match the vehicle's style, perspective, and lighting perfectly. 
The result should look like a factory-installed modification.`;

  return generateCustomization(enhancedPrompt, vehicleInfo, 'part_replacement', options);
};

/**
 * Generate multi-modification visualization
 * @param {Array} modifications - Array of { category, type, description }
 * @param {object} vehicleInfo - Vehicle details
 * @param {object} options - Generation options
 */
const generateMultiModification = async (modifications, vehicleInfo = {}, options = {}) => {
  const modList = modifications
    .map((m, i) => `${i + 1}. ${m.description}`)
    .join('; ');

  return generateCustomization(modList, vehicleInfo, 'multi_modification', options);
};

/**
 * Get AI recommendations for a vehicle
 * Uses Groq LLM (already configured in the backend) for text recommendations
 * @param {object} vehicleInfo - { make, model, year, color }
 * @returns {Promise<Array<{category, type, description, estimated_cost_pkr}>>}
 */
const getAIRecommendations = async (vehicleInfo) => {
  const prompt = buildRecommendationPrompt(vehicleInfo);

  try {
    // Use Groq API (already configured) for text-based recommendations
    const payload = JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are an expert automotive customization advisor specializing in Pakistani market vehicles. Return ONLY valid JSON arrays with no additional text.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    });

    const result = await new Promise((resolve, reject) => {
      const req = https.request('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.groqApiKey}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
        timeout: 30000,
      }, (res) => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString());
            if (res.statusCode !== 200) {
              reject(new Error(body.error?.message || `Groq error ${res.statusCode}`));
            } else {
              resolve(body);
            }
          } catch (e) {
            reject(new Error('Failed to parse Groq response'));
          }
        });
        res.on('error', reject);
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('Groq request timed out')); });
      req.write(payload);
      req.end();
    });

    const content = result.choices[0]?.message?.content || '[]';
    // Extract JSON array from response (handle markdown code blocks)
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.warn('[AI-Provider] Could not parse recommendations JSON');
      return getDefaultRecommendations(vehicleInfo);
    }

    const recommendations = JSON.parse(jsonMatch[0]);
    return recommendations.slice(0, 6);
  } catch (error) {
    console.error('[AI-Provider] Recommendations error:', error.message);
    return getDefaultRecommendations(vehicleInfo);
  }
};

/**
 * Default recommendations fallback
 */
const getDefaultRecommendations = (vehicleInfo) => {
  return [
    { category: 'exterior', type: 'paint', description: 'Metallic pearl white paint with ceramic coating', estimated_cost_pkr: 120000 },
    { category: 'exterior', type: 'wheels', description: '18-inch black alloy sport rims with low-profile tires', estimated_cost_pkr: 85000 },
    { category: 'exterior', type: 'spoiler', description: 'Carbon fiber rear lip spoiler', estimated_cost_pkr: 35000 },
    { category: 'interior', type: 'seats', description: 'Premium black leather seat covers with red stitching', estimated_cost_pkr: 45000 },
    { category: 'interior', type: 'ambient_lighting', description: 'RGB ambient lighting kit with app control', estimated_cost_pkr: 15000 },
    { category: 'performance', type: 'exhaust', description: 'Stainless steel sport exhaust with dual tips', estimated_cost_pkr: 55000 },
  ];
};

// ─── Modification Library ────────────────────────────────────────────────────

const MODIFICATION_LIBRARY = {
  exterior: {
    name: 'Exterior',
    icon: 'car-sport-outline',
    items: [
      { type: 'paint', name: 'Paint / Color Change', description: 'Full body repaint or color change', promptHint: 'Change the car body color to', estimatedCostRange: [60000, 200000], icon: 'color-palette-outline' },
      { type: 'wrap', name: 'Vinyl Wrap', description: 'Full or partial vehicle wrap', promptHint: 'Apply a vinyl wrap in', estimatedCostRange: [80000, 250000], icon: 'layers-outline' },
      { type: 'wheels', name: 'Rims & Wheels', description: 'Alloy, forged, or sport rims', promptHint: 'Install new alloy rims, style:', estimatedCostRange: [40000, 180000], icon: 'ellipse-outline' },
      { type: 'spoiler', name: 'Spoiler', description: 'Rear or roof spoiler', promptHint: 'Add a rear spoiler, style:', estimatedCostRange: [15000, 60000], icon: 'arrow-up-outline' },
      { type: 'bodykit', name: 'Body Kit', description: 'Front/rear bumper, side skirts', promptHint: 'Install a body kit with', estimatedCostRange: [80000, 350000], icon: 'shapes-outline' },
      { type: 'headlights', name: 'Headlights', description: 'LED, projector, or custom headlights', promptHint: 'Upgrade headlights to', estimatedCostRange: [25000, 120000], icon: 'flashlight-outline' },
      { type: 'tint', name: 'Window Tint', description: 'Window tinting / darkening', promptHint: 'Tint all windows to', estimatedCostRange: [8000, 25000], icon: 'contrast-outline' },
      { type: 'stripes', name: 'Racing Stripes', description: 'Racing or decorative stripes', promptHint: 'Add racing stripes in', estimatedCostRange: [10000, 40000], icon: 'remove-outline' },
      { type: 'grille', name: 'Front Grille', description: 'Custom or sport front grille', promptHint: 'Replace front grille with', estimatedCostRange: [15000, 80000], icon: 'grid-outline' },
      { type: 'mirrors', name: 'Side Mirrors', description: 'Custom or carbon fiber mirrors', promptHint: 'Replace side mirrors with', estimatedCostRange: [8000, 35000], icon: 'eye-outline' },
    ],
  },
  interior: {
    name: 'Interior',
    icon: 'car-outline',
    items: [
      { type: 'seats', name: 'Seat Covers', description: 'Leather, suede, or fabric covers', promptHint: 'Install seat covers in', estimatedCostRange: [15000, 80000], icon: 'bed-outline' },
      { type: 'steering', name: 'Steering Cover', description: 'Leather or carbon fiber steering wrap', promptHint: 'Add a steering wheel cover in', estimatedCostRange: [3000, 15000], icon: 'radio-outline' },
      { type: 'dashboard', name: 'Dashboard Trim', description: 'Carbon fiber, wood, or custom trim', promptHint: 'Upgrade dashboard trim to', estimatedCostRange: [20000, 100000], icon: 'tv-outline' },
      { type: 'ambient_lighting', name: 'Ambient Lighting', description: 'LED interior lighting kit', promptHint: 'Install ambient interior lighting in', estimatedCostRange: [8000, 35000], icon: 'bulb-outline' },
      { type: 'gear_knob', name: 'Gear Knob', description: 'Custom shift knob', promptHint: 'Replace gear knob with', estimatedCostRange: [3000, 20000], icon: 'hand-right-outline' },
      { type: 'floor_mats', name: 'Floor Mats', description: 'Custom or luxury floor mats', promptHint: 'Install premium floor mats in', estimatedCostRange: [5000, 25000], icon: 'square-outline' },
      { type: 'infotainment', name: 'Infotainment', description: 'Upgraded head unit or display', promptHint: 'Upgrade the infotainment system to', estimatedCostRange: [25000, 150000], icon: 'musical-notes-outline' },
    ],
  },
  performance: {
    name: 'Performance',
    icon: 'speedometer-outline',
    items: [
      { type: 'exhaust', name: 'Exhaust System', description: 'Sport or performance exhaust', promptHint: 'Install a sport exhaust system,', estimatedCostRange: [30000, 120000], icon: 'flame-outline' },
      { type: 'air_intake', name: 'Air Intake', description: 'Cold air intake system', promptHint: 'Install a cold air intake system', estimatedCostRange: [15000, 50000], icon: 'cloud-outline' },
      { type: 'brakes', name: 'Brake Calipers', description: 'Upgraded or painted brake calipers', promptHint: 'Upgrade brake calipers to', estimatedCostRange: [20000, 100000], icon: 'disc-outline' },
      { type: 'suspension', name: 'Suspension', description: 'Lowered or sport suspension', promptHint: 'Install sport suspension,', estimatedCostRange: [40000, 150000], icon: 'swap-vertical-outline' },
      { type: 'intercooler', name: 'Intercooler', description: 'Front-mount intercooler', promptHint: 'Add a front-mount intercooler', estimatedCostRange: [30000, 80000], icon: 'snow-outline' },
    ],
  },
};

const getModificationLibrary = (category = null) => {
  if (category && MODIFICATION_LIBRARY[category]) {
    return { [category]: MODIFICATION_LIBRARY[category] };
  }
  return MODIFICATION_LIBRARY;
};

const getLibraryCategories = () => {
  return Object.entries(MODIFICATION_LIBRARY).map(([key, val]) => ({
    key,
    name: val.name,
    icon: val.icon,
    itemCount: val.items.length,
  }));
};

module.exports = {
  generateCustomization,
  generatePartReplacement,
  generateMultiModification,
  getAIRecommendations,
  getModificationLibrary,
  getLibraryCategories,
  buildAutomotivePrompt,
  getProvider,
};
