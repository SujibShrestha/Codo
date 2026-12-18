import {execa} from "execa";
import path from "node:path";


const ALLOWED_COMMANDS = ["npm", "npx", "node"];

export async function executeCommandTool(
    command : string,
    args : string[]=[],
    directory = '.'
){
    try{
        if(!ALLOWED_COMMANDS.includes(command)){
            throw new Error(`Command not allowed: ${command}`);
        }

        const workspace = path.resolve(process.cwd());
        const target = path.resolve(workspace, directory);
        const relative = path.relative(workspace, target);

        // Prevent executing commands outside the workspace
        if (
            relative ||
            relative === ".." ||
            relative.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relative)
        ) {
            throw new Error("Invalid directory path: outside workspace");
        }

        const result = await execa(command, args, { cwd: target , timeout:30_000,reject:false,maxBuffer:  1024 * 1024});

        return {
            success: result.exitCode === 0,
            command: `${command} ${args.join(" ")}`,
            exitCode: result.exitCode,
            stdout: result.stdout,
            stderr: result.stderr,
        };
    }
    catch(error){
        return {
            success: false,
            error: error instanceof Error
                ? error.message
                : "Unknown error",
        }
    }
}