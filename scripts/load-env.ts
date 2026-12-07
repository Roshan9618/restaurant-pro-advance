/** Must be the FIRST import of every script: ES imports are hoisted, so env has to load in its own module. */
import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
