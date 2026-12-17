import {readdir} from "node:fs/promises";
import path from "node:path";

export async function listFilesTool(directory="."){
    try {
        const workspace = path.resolve(process.cwd());
        const target = path.resolve(workspace, directory);
        const relative= path.relative(workspace, target);
        if (
            relative === ".." ||
            relative.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relative)
        ) {
            throw new Error("Access outside workspace is not allowed");
        }

        const entries = await readdir(target, {
            withFileTypes: true,
        });


        return {
            success: true,
            files: entries
                .filter(entry => entry.name !== "node_modules" && entry.name !== ".git")
                .map(entry => ({
                    name: entry.name,
                    type: entry.isDirectory() ? "directory" : "file",
                })),
        };


    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
        };
    }
}