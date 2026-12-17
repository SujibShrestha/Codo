
import { config } from "dotenv";
import { parseArgs } from "node:util";
import { client } from "./llm/client.js";

config();

const { values } = parseArgs({
    options: {
        prompt: {
            type: "string",
            short: "p",
        },
        model: {
            type: "string",
            default: "openai/gpt-oss-120b",
        },
    },
});

async function main() {
    if (!values.prompt) {
        console.error("Missing prompt argument");
        process.exit(1);
    }

    const response = await client.responses.create({
        model: values.model,
        input: values.prompt,
        max_output_tokens: 1000,
    });

    console.log("\nCodo:", response.output_text);
}

main().catch((error) => {
    console.error("Agent error:", error);
    process.exit(1);
});
