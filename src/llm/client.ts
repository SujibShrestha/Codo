import { config } from "dotenv";
import OpenAI from "openai";

config();

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing from .env");
}

export const client = new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
});
