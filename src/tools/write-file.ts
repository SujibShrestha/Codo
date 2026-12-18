
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export async function writeFileTool(
    filePath: string,
    content: string
) {
    try {
        const workspace = path.resolve(process.cwd());
        const target = path.resolve(workspace, filePath);
        const relative = path.relative(workspace, target);

        // Prevent writing outside the workspace
        if (
            !relative ||
            relative === ".." ||
            relative.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relative)
        ) {
            throw new Error("Invalid file path: outside workspace");
        }

        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content, "utf-8");

        return {
            success: true,
            message: `File created: ${relative}`,
        };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error
                ? error.message
                : "Unknown error",
        };
    }
}
