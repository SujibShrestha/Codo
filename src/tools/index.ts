
import type { ChatCompletionTool } from "openai/resources/chat/completions";

import { readFileTool } from "./read-file.js";

export const tools: ChatCompletionTool[] = [
    {
        type: "function",
        function: {
            name: "read_file",
            description: "Read a file from the current project workspace.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Relative path of the file to read",
                    },
                },
                required: ["path"],
                additionalProperties: false,
            },
        },
    },
];

export async function executeTool(
    name: string,
    args: { path: string }
) {
    switch (name) {
        case "read_file":
            return await readFileTool(args.path);

        default:
            throw new Error(`Unknown tool: ${name}`);
    }
}


