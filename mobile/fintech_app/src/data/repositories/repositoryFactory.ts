import type { RepositorySet } from "../../domain/repositories/RepositorySet";
import { createApiRepositories } from "./api/ApiRepositories";
import { createDemoRepositories } from "./demo/DemoRepositories";

export type AppDataMode = "demo" | "api";

const apiRepos = createApiRepositories();
const demoRepos = createDemoRepositories();

export function getRepositories(mode: AppDataMode): RepositorySet {
  return mode === "demo" ? demoRepos : apiRepos;
}
