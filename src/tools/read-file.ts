import {readFile} from "node:fs/promises";

export async function readFileTool(path: string){
    try {
         const content = await readFile(path, "utf-8");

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