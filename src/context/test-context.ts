import { getProjectContext } from "./project-context.js";

const context = await getProjectContext();

console.log(JSON.stringify(context, null, 2));