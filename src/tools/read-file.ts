import {readFile} from "node:fs/promises";
import path from "node:path";

export async function readFileTool(filePath: string){
    try {
        const workspace = path.resolve(process.cwd());
        const resolvedPath = path.resolve(workspace, filePath);
        const relativePath = path.relative(workspace, resolvedPath);


        if (
            relativePath === ".." ||
            relativePath.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relativePath)
        ) {
            throw new Error("Access outside the project workspace is not allowed");
        }
         const content = await readFile(resolvedPath, "utf-8");

        return {
            success: true,
            content,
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