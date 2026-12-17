import {config} from "dotenv";
import {parseArgs} from "node:util";
import { OpenAI } from "openai/client";

config();

const {values} = parseArgs({
    options: {
        prompt:{type:"string",short:"p"},
        model:{type:"string",default:"gpt-oss-120b"},
    }
});

if(!values.prompt){
    console.error("Missing prompt argument");
    process.exit(1); //failed
}

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});



