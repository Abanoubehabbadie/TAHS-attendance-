
import { GoogleGenAI } from "@google/genai";

if (!process.env.API_KEY) {
  // This is a placeholder for development.
  // In a real deployment, the API key would be set in the environment.
  console.warn("API_KEY environment variable not set. Using a placeholder. AI features will not work.");
  process.env.API_KEY = "YOUR_API_KEY_HERE";
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateReportSummary = async (reportData: string): Promise<string> => {
  if (process.env.API_KEY === "YOUR_API_KEY_HERE") {
    return new Promise(resolve => setTimeout(() => resolve("AI functionality is disabled. Please configure your API key. This is a placeholder summary highlighting the need for an API key to generate a real one."), 1000));
  }

  try {
    const prompt = `
      You are an academic assistant. Your task is to summarize a student attendance report for a university Head Master.
      The report contains data for the current week and attendance trends over the last 4 weeks.
      Your summary should be professional, concise, and highlight key insights.
      Specifically, identify:
      1. The total number of students and the number of absent students for the CURRENT week.
      2. Any significant attendance trends for individual students (e.g., improving attendance, consistently absent, consecutive absences).
      3. List the names of any students with worrying attendance patterns.
      4. Provide a concluding sentence about the section's overall attendance health.

      Here is the report:
      ---
      ${reportData}
      ---
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    return response.text;
  } catch (error) {
    console.error("Error generating report summary:", error);
    return "An error occurred while generating the AI summary. Please check the console for details.";
  }
};