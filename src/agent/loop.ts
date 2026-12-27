import { ChatCompletionMessageParam } from "openai/resources.js";
import {client} from "../llm/client.js";
import {executeTool,tools} from "../tools/index.js";
import { getProjectContext } from "../context/project-context.js";
import { loadSession, saveSession } from "../sessions/session.js";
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

PROJECT RULES:
1. Use the provided project context to understand the codebase.
2. Never assume a file exists without checking.
3. Read relevant files before modifying them.
4. Use edit_file for modifying existing files.
5. Use write_file for creating new files.
6. Use execute_command to run tests and builds when appropriate.
7. Explain errors and never pretend an operation succeeded.
8. Avoid unnecessary tool calls.
9. Summarize your changes after completing a task.

You are operating inside the current project workspace.
`;

export async function runAgent(prompt: string, model: string, sessionId = "default") {
    const history = await loadSession(sessionId);
    const messages: ChatCompletionMessageParam[] = [
        {role: "system", content: SYSTEM_PROMPT + `
            PROJECT CONTEXT:
            ${JSON.stringify(await getProjectContext(), null, 2)}
        `},
        ...history,
        {role: "user", content: prompt},
    ];

    // Persist all messages after the system prompt
    const save = () => saveSession(sessionId, messages.slice(1));
    await save();

    const MAX_ITERATIONS = 8;

    for (let i = 0; i <= MAX_ITERATIONS; i++) {
        const isFinalTurn = i === MAX_ITERATIONS;
        const response = await client.chat.completions.create({
            model,
            messages,
            ...(isFinalTurn ? {} : { tools, tool_choice: "auto" as const }),
        });

        const message = response.choices[0]?.message;

        if (!message) {
            throw new Error("No message returned from the model");
        }
        // Save the assistant response
        messages.push(message);

        // IF there is no tool calls, the agent is finished
        if(isFinalTurn || !message.tool_calls?.length) {
            await save();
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
       
                const result = await executeTool(name, args);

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

        await save();
    }

    console.log("Codo: Maximum tool iterations reached.");
}