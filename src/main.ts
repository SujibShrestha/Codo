
import { config } from "dotenv";
import { parseArgs } from "node:util";
import {runAgent} from "./agent/loop.js";
import { listSessions } from "./sessions/session.js";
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
        session: {
            type: "string",
            short: "s",
            default: "default",
        },
        "list-sessions": {
            type: "boolean",
        },
    },
});

async function main() {
    if (values["list-sessions"]) {
        const sessions = await listSessions();
        if (sessions.length === 0) {
            console.log("No sessions found.");
            return;
        }
        for (const session of sessions) {
            console.log(`${session.id}\t${session.updatedAt}\t${session.messageCount} messages`);
        }
        return;
    }

    if (!values.prompt) {
        console.error("Missing prompt argument");
        process.exit(1);
    }

    await runAgent(values.prompt, values.model, values.session);
}

main().catch((error) => {
    console.error("Codo error:", error);
    process.exit(1);
});
