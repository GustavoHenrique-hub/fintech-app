import type { RepositorySet } from "../../domain/repositories/RepositorySet";
import { createApiRepositories } from "./api/ApiRepositories";

const apiRepos = createApiRepositories();

export function getRepositories(): RepositorySet {
  return apiRepos;
}
