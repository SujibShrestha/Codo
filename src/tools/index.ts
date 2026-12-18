
import type { ChatCompletionTool } from "openai/resources/chat/completions";

import { readFileTool } from "./read-file.js";
import { listFilesTool } from "./list-file.js";
import {writeFileTool} from "./write-file.js"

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
    {
        type:'function',
        function:{
            name: "list_files",
            description: "List files and directories in the project workspace. Use the argument 'path' for the directory, and '.' to list the root directory.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Directory path relative to workspace. Use '.' for the root directory.",
                    },
                },
                required: ["path"],
                additionalProperties: false,
            },
        }
    },{
    type: "function",
    function: {
        name: "write_file",
        description: "Create or write a file in the project workspace.",
        parameters: {
            type: "object",
            properties: {
                path: { type: "string" },
                content: { type: "string" },
            },
            required: ["path", "content"],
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
        case "list_files":
            return await listFilesTool(args.path);
        case "write_file":
            return await writeFileTool(args.path, (args as any).content);
        default:
            throw new Error(`Unknown tool: ${name}`);
    }
}

