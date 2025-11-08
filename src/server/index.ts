export type {
	PaginationParams,
	PaginatedResponse,
} from "../shared/types"

export type {
	CreatePaginatedResponse,
	CreatePaginatedPrismaResponse,
} from "./pagination"

export { withPagination, createPaginatedResponse } from "./pagination"
