import { ChatCompletionMessageParam } from "openai/resources.js";
import {client} from "../llm/client.js";
import {executeTool,tools} from "../tools/index.js";

const SYSTEM_PROMPT = `
You are Codo, an AI coding agent.

You help users understand and work with their codebases.

Rules:
- Use read_file when you need to inspect a file.
- Use list_files to explore directories.
- For list_files, provide the argument "path", using "." for the root.
- Use write_file to create new files when requested.
- Never pretend you have read a file you haven't accessed.
- Explain what you did.
- If a tool fails, explain the error.
`;

export async function runAgent(prompt: string,model: string) {
    const messages:ChatCompletionMessageParam[] = [
        {role: "system", content: SYSTEM_PROMPT},
        {role: "user", content: prompt},
    ];

    const MAX_ITERATIONS = 5;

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

                
                if (
                    typeof args !== "object" ||
                    args === null ||
                    typeof (args as { path?: unknown }).path !== "string"
                ) {
                    throw new Error("Invalid tool arguments");
                } 
                
                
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