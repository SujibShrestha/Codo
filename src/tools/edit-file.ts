import {readFile, writeFile} from "node:fs/promises";
import path from "node:path"

export async function editFileTool(
    filePath:string,
    oldText:string,
    newText:string
){
     try {
        const workspace = path.resolve(process.cwd());
        const target = path.resolve(workspace, filePath);
        const relative = path.relative(workspace, target);

        // Prevent editing outside the workspace
        if (
            !relative ||
            relative === ".." ||
            relative.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relative)
        ) {
            throw new Error("Invalid file path: outside workspace");
        }

        if (!oldText) {
            throw new Error("oldText cannot be empty");
        }

        const content = await readFile(target, "utf-8");

        // Check how many times oldText appears
        const occurrences = content.split(oldText).length - 1;

        if (occurrences === 0) {
            throw new Error("Text to replace was not found");
        }

         if (occurrences > 1) {
            throw new Error(
                `Found ${occurrences} matches. Please provide more specific oldText.`
            );
        }

        // Replace the matching text
        const updatedContent = content.replace(oldText, () => newText);

        // Save changes
        await writeFile(target, updatedContent, "utf-8");
        return {
            success: true,
            message: `File edited successfully: ${relative}`,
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