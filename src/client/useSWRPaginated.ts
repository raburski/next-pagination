import { useState, useCallback, useEffect } from "react"
import useSWR from "swr"
import type { PaginatedResponse } from "../shared/types"

export interface UseSWRPaginatedOptions {
	limit?: number
	enabled?: boolean
}

export function useSWRPaginated<T>(
	endpoint: string | null,
	options: UseSWRPaginatedOptions = {}
) {
	const { limit = 20, enabled = true } = options
	const [page, setPage] = useState(1)
	const [allData, setAllData] = useState<T[]>([])
	const [totalCount, setTotalCount] = useState(0)
	const [hasMore, setHasMore] = useState(false)

	const { data, error, isLoading, mutate } = useSWR<PaginatedResponse<T>>(
		enabled && endpoint ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${page}&limit=${limit}` : null,
		{
			// Prevent multiple requests to the same endpoint
			dedupingInterval: 2000,
			// Don't revalidate on focus to prevent unnecessary requests
			revalidateOnFocus: false,
			// Don't revalidate on reconnect to prevent unnecessary requests
			revalidateOnReconnect: false,
		}
	)

	const loadMore = useCallback(() => {
		if (data?.hasMore) {
			setPage((prev) => prev + 1)
		}
	}, [data?.hasMore])

	const resetPagination = useCallback(() => {
		setPage(1)
		setAllData([])
		setTotalCount(0)
		setHasMore(false)
	}, [])

	const goToPage = useCallback((newPage: number) => {
		setPage(newPage)
	}, [])

	useEffect(() => {
		setPage(1)
		setAllData([])
		setTotalCount(0)
		setHasMore(false)
	}, [endpoint])

	useEffect(() => {
		if (data) {
			if (page === 1) {
				setAllData(data.data)
			} else {
				setAllData((prev: T[]) => {
					const existingIds = new Set(
						prev
							.map((item) => (item as unknown as { id?: string | number })?.id)
							.filter((id): id is string | number => id !== undefined)
					)
					const newItems = data.data.filter((item) => {
						const id = (item as unknown as { id?: string | number })?.id
						return id === undefined || !existingIds.has(id)
					})
					return [...prev, ...newItems]
				})
			}
			setTotalCount(data.totalCount)
			setHasMore(data.hasMore)
		}
	}, [data, page])

	const isLoadingMore = isLoading && allData.length > 0

	const optimisticUpdate = useCallback((updater: (data: T[]) => T[]) => {
		setAllData((prevData: T[]) => updater(prevData))
	}, [])

	return {
		data: allData,
		error,
		isLoading,
		isLoadingMore,
		mutate,
		optimisticUpdate,
		totalCount,
		hasMore,
		page,
		loadMore,
		resetPagination,
		goToPage,
	}
}
