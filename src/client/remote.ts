/**
 * Client fetch face for the host `/file-search/api` methods.
 * Named `remote` to match the plan; the runtime is HTTP, not Typert.
 */
export { searchContent, searchFiles, type SearchScope } from './api.ts'
