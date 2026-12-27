import {
    mkdir,
    readFile,
    readdir,
    stat,
    writeFile,
} from "node:fs/promises";

import path from "node:path";

import type {
    ChatCompletionMessageParam,
} from "openai/resources/chat/completions";

const SESSION_DIR = path.resolve(process.cwd(), ".codo", "sessions");

// Validate session IDs before using them as filenames
function getSessionPath(sessionId: string) {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(sessionId)) {
        throw new Error("Invalid session ID");
    }

    return path.join(SESSION_DIR, `${sessionId}.json`);
}

// Load previous conversation
export async function loadSession(
    sessionId: string
): Promise<ChatCompletionMessageParam[]> {
    const sessionPath = getSessionPath(sessionId);

    try {
        const content = await readFile(sessionPath, "utf-8");
        const messages: unknown = JSON.parse(content);

        if (!Array.isArray(messages)) {
            throw new Error("Invalid session file format");
        }

        return messages as ChatCompletionMessageParam[];

    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            return [];
        }

        throw error;
    }
}

// Save conversation
export async function saveSession(
    sessionId: string,
    messages: ChatCompletionMessageParam[]
) {
    const sessionPath = getSessionPath(sessionId);

    await mkdir(SESSION_DIR, { recursive: true });

    await writeFile(
        sessionPath,
        JSON.stringify(messages, null, 2),
        "utf-8"
    );
}

// List saved sessions, most recently updated first
export async function listSessions() {
    let entries: string[];

    try {
        entries = await readdir(SESSION_DIR);
    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            return [];
        }
        throw error;
    }

    const sessions: { id: string; updatedAt: string; messageCount: number }[] = [];

    for (const entry of entries) {
        if (!entry.endsWith(".json")) continue;

        const id = entry.slice(0, -".json".length);
        if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) continue;

        try {
            const sessionPath = path.join(SESSION_DIR, entry);
            const messages: unknown = JSON.parse(await readFile(sessionPath, "utf-8"));
            if (!Array.isArray(messages)) continue;

            sessions.push({
                id,
                updatedAt: (await stat(sessionPath)).mtime.toISOString(),
                messageCount: messages.length,
            });
        } catch {
            // Skip unreadable session files.
        }
    }

    return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
