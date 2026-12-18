
import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { z } from "zod";

import { readFileTool } from "./read-file.js";
import { listFilesTool } from "./list-file.js";
import {writeFileTool} from "./write-file.js"
import { editFileTool } from "./edit-file.js";
import { executeCommandTool } from "./execute-file.js";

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
    {
        type: "function",
        function: {
            name: "edit_file",
            description: "Edit a file in the project workspace.",
            parameters: {
                type: "object",
                properties: {
                    path: { type: "string" },
                    old_text: { type: "string" },
                    new_text: { type: "string" },
                },
                required: ["path", "old_text", "new_text"],
                additionalProperties: false,
            },
        },
    },
    {
        type: "function",
        function: {
            name: "execute_command",
            description: "Execute a command in the project workspace.",
            parameters: {
                type: "object",
                properties: {
                    command: { type: "string" },
                    args: { type: "array", items: { type: "string" } },
                    directory: { type: "string" },
                },
                required: ["command"],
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
        case "read_file":{
            const schema = z.object({ path: z.string() });
            const parsed = schema.parse(args);
            return await readFileTool(parsed.path);
        }
        case "list_files":{
            const schema = z.object({ path: z.string() });
            const parsed = schema.parse(args);
            return await listFilesTool(parsed.path);
        }
        case "write_file":{
            const schema = z.object({ path: z.string(), content: z.string() });
            const parsed = schema.parse(args);
            return await writeFileTool(parsed.path, parsed.content);
        }
        case "edit_file":{
            const schema = z.object({ path: z.string(), old_text: z.string(), new_text: z.string() });
            const parsed = schema.parse(args);
            return await editFileTool(parsed.path, parsed.old_text, parsed.new_text);
        }
        case "execute_command":{
            const schema = z.object({ command: z.string(), args: z.array(z.string()).optional(), directory: z.string().optional() });
            const parsed = schema.parse(args);
            return await executeCommandTool(parsed.command, parsed.args ?? [], parsed.directory ?? '.');
        }
        default:
            throw new Error(`Unknown tool: ${name}`);
    }
}

