
import { config } from "dotenv";
import { parseArgs } from "node:util";
import {runAgent} from "./agent/loop.js";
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

    await runAgent(values.prompt, values.model);
}

main().catch((error) => {
    console.error("Codo error:", error);
    process.exit(1);
});
