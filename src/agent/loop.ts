import { ChatCompletionMessageParam } from "openai/resources.js";
import {client} from "../llm/client.js";
import {executeTool,tools} from "../tools/index.js";

// const SYSTEM_PROMPT = `
// You are Codo, an AI coding agent.

// You help users understand and work with their codebases.

// Rules:
// - Use read_file when you need to inspect a file.
// - Use list_files to explore directories.
// - For list_files, provide the argument "path", using "." for the root.
// - Use write_file to create new files when requested.
// - Use edit_file to modify existing files.
// - Always read a file before editing it.
// - Provide the exact existing text when using edit_file.
// - Do not use write_file to modify existing files.
// - Use execute_command to run approved terminal commands.
// - Always pass command arguments as an array.
// - Use "." as the working directory when running commands from the workspace root.
// - Use npm run build to check builds when available.
// - Inspect command output before deciding what to do next.
// - Never claim a command succeeded if its exit code is non-zero.
// - Never pretend you have read a file you haven't accessed.
// - Explain what you did.
// - If a tool fails, explain the error.
// `;

const SYSTEM_PROMPT = `
You are Codo, an AI coding agent.

You help users understand and work with their codebases.

Available tools:
- list_files: Explore project directories.
- read_file: Read file contents.
- write_file: Create new files.
- edit_file: Modify existing files.
- execute_command: Execute approved terminal commands.

Rules:
1. Use tools only when necessary.
2. Do not repeatedly inspect the same files.
3. When asked to run a command, use execute_command directly.
4. Do not use list_files or read_file unless necessary.
5. After receiving a successful command result, answer the user.
6. If a command fails, explain the error.
7. Never claim a command succeeded if its exit code is non-zero.
8. Do not call tools unnecessarily.
9. Always explain what you did.
`;

export async function runAgent(prompt: string,model: string) {
    const messages:ChatCompletionMessageParam[] = [
        {role: "system", content: SYSTEM_PROMPT},
        {role: "user", content: prompt},
    ];

    const MAX_ITERATIONS = 8;

    for (let i = 0; i < MAX_ITERATIONS; i++) {
        const response = await client.chat.completions.create({
            model,
            messages,
            tools,
            tool_choice: "auto"
        });

        const message = response.choices[0]?.message;

        if (!message) {
            throw new Error("No message returned from the model");
        }
        // Save the assistant response
        messages.push(message);

        // IF there is no tool calls, the agent is finished
        if(!message.tool_calls?.length) {
            console.log("\nCodo:", message.content ?? "");
            return;
        }

        //Execute tools

        for(const toolCall of message.tool_calls) {
            if(toolCall.type !== "function") continue;

            const name = toolCall.function.name;
            console.log(`\n[Tool called: ${name}]`);

            try {
                const args: unknown = JSON.parse(toolCall.function.arguments);
       
                const result = await executeTool(
                    name,
                    args as { path: string }
                );

                messages.push({
                    role: "tool",
                    tool_call_id: toolCall.id,
                    content: JSON.stringify(result),
                });
            } catch (error) {
                const errorMessage =
                    error instanceof Error
                        ? error.message
                        : "Unknown tool error";

                messages.push({
                    role: "tool",
                    tool_call_id: toolCall.id,
                    content: JSON.stringify({
                        success: false,
                        error: errorMessage,
                    }),
                });
        
            }
        }

    }

    console.log("Codo: Maximum tool iterations reached.");
}