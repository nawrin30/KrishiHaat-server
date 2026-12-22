
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Batch = require('../batch/batch.model');

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || ''
);

// Primary এবং fallback models
const MODELS = [
  process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  'gemini-3.5-flash-lite'
];

// Temporary errors হলে retry
const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function isTemporaryError(error) {
  const status = Number(error.status || 0);

  return (
    [408, 429, 500, 502, 503, 504, 529].includes(status) ||
    /high demand|overloaded|temporarily unavailable/i.test(
      error.message || ''
    )
  );
}

async function generateAnswer(systemPrompt) {
  let lastError;

  for (const modelName of MODELS) {
    const model = genAI.getGenerativeModel({
      model: modelName
    });

    // প্রতি model-এ সর্বোচ্চ ২ বার চেষ্টা
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(
          `Trying AI model: ${modelName}, attempt: ${attempt}`
        );

        const result = await model.generateContent(systemPrompt);
        const answer = result.response.text();

        if (!answer) {
          throw new Error('Empty AI response');
        }

        console.log(`AI response successful: ${modelName}`);
        return answer;

      } catch (error) {
        lastError = error;

        console.error(
          `AI model ${modelName} failed:`,
          error.status || error.message
        );

        // Permanent error হলে আর retry নয়
        if (!isTemporaryError(error)) {
          break;
        }

        // পরের attempt-এর আগে অপেক্ষা
        if (attempt < 2) {
          await sleep(1500);
        }
      }
    }
  }

  throw lastError || new Error('All AI models failed');
}

exports.assistant = async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        message: 'AI assistant is not configured.'
      });
    }

    const prompt = String(req.body.message || '').trim();

    if (!prompt || prompt.length > 1500) {
      return res.status(400).json({
        message: 'Enter a message up to 1500 characters.'
      });
    }

    const batches = await Batch.find({
      status: 'open',
      availableKg: { $gt: 0 },
      harvestDate: { $gt: new Date() }
    })
      .select(
        'title cropName district harvestDate pricePerKg availableKg farmName'
      )
      .limit(30)
      .lean();

    const system = `
You are KrishiHaat's helpful agricultural assistant.

Help users with:
- Crop cultivation
- Crop diseases
- Fertilizers
- Irrigation
- Harvesting
- Farm produce
- Pre-orders and delivery

Use simple language.
Never invent product availability or prices.
Use only the provided batch information for availability and prices.

Current available batches:
${JSON.stringify(batches)}

User question:
${prompt}
`;

    const answer = await generateAnswer(system);

    return res.status(200).json({ answer });

  } catch (error) {
    console.error('AI Assistant Error:', {
      status: error.status,
      message: error.message
    });

    return res.status(503).json({
      message:
        'Our AI assistant is temporarily busy. Please try again shortly.'
    });
  }
};
