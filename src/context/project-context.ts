import { readdir,readFile } from "node:fs/promises";
import path from "node:path";

const IGNORED_DIRS = new Set(["node_modules", ".git", ".idea", ".vscode","dist", "build", "out", ".next"]);

const MAX_FILES = 100;
const MAX_FILE_SIZE = 1024 * 1024; // 1MB

async function readConfigFile(root:string, fileName:string) {

    try {
        const filePath = path.join(root, fileName);
        const content = await readFile(filePath, "utf-8");

        return content.slice(0, MAX_FILE_SIZE);
    } catch {
        return null;
    }
}

async function getProjectFiles(
    directory:string,
    root:string,
    files: string[] = []
){
    if (files.length >= MAX_FILES) {
        return files;
    }

    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
        if (files.length >= MAX_FILES) break;

        if (entry.name.startsWith(".") && entry.name !== ".github") {
            continue;
        }
        if(entry.isDirectory())
            {
                if(IGNORED_DIRS.has(entry.name)) 
            continue;

              await getProjectFiles(
                path.join(directory, entry.name),
                root,
                files
            );

        }else if(entry.isFile()){
            const filePath = path.join(directory, entry.name);
            files.push(path.relative(root, filePath));
    }
}
    return files;

}


export async function getProjectContext() {
    const root = path.resolve(process.cwd());

    const [packageJson, tsConfig, files] = await Promise.all([
        readConfigFile(root, "package.json"),
        readConfigFile(root, "tsconfig.json"),
        getProjectFiles(root, root),
    ]);

    let projectName = path.basename(root);
    let dependencies: string[] = [];
    let scripts: Record<string, string> = {};

    if (packageJson) {
        try {
            const pkg = JSON.parse(packageJson);

            projectName = pkg.name ?? projectName;

            dependencies = [
                ...Object.keys(pkg.dependencies ?? {}),
                ...Object.keys(pkg.devDependencies ?? {}),
            ];

            scripts = pkg.scripts ?? {};
        } catch {
            // Keep defaults if package.json is invalid
        }
    }

    return {
        root,
        projectName,
        projectType: packageJson ? "Node.js" : "Unknown",
        dependencies,
        scripts,
        tsConfig,
        files,
    };
}