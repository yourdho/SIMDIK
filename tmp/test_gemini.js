
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listModels() {
    const key = "AIzaSyBZYhu-drA5Yzsutgn0CwIwCFo53fl21II";
    const genAI = new GoogleGenerativeAI(key);

    const modelsToTry = [
        "gemini-1.5-flash-002",
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        "gemini-pro"
    ];

    for (const modelName of modelsToTry) {
        try {
            console.log(`Trying ${modelName}...`);
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hi");
            console.log(`✅ Success with ${modelName}:`, result.response.text());
            return;
        } catch (error) {
            console.error(`❌ Error with ${modelName}:`, error.status, error.message);
        }
    }
}

listModels();
