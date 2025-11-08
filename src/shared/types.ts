export interface PaginationParams {
	page: number
	limit: number
	skip: number
}

export interface PaginatedResponse<T> {
	data: T[]
	totalCount: number
	hasMore: boolean
	page: number
	limit: number
}
