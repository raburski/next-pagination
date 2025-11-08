import { NextRequest, NextResponse } from "next/server"
import { APIHandler, APIContext } from "@raburski/next-api-middleware"
import type { PaginationParams, PaginatedResponse } from "../shared/types"

export type CreatePaginatedResponse = <TData>(
	data: TData[],
	totalCount: number
) => PaginatedResponse<TData>

interface PrismaModel<TData> {
	findMany: (args: Record<string, unknown>) => Promise<TData[]>
	count: (args?: Record<string, unknown>) => Promise<number>
}

export type CreatePaginatedPrismaResponse = <TData>(
	model: PrismaModel<TData>,
	args: Record<string, unknown>,
	countArgs?: Record<string, unknown>
) => Promise<PaginatedResponse<TData>>

type PaginationContextExtras = {
	pagination: PaginationParams
	createPaginatedResponse: CreatePaginatedResponse
	createPaginatedPrismaResponse: CreatePaginatedPrismaResponse
}

export const withPagination = <T = any>(
	handler: APIHandler<T & PaginationContextExtras>
): APIHandler<T> => {
	return async (request: NextRequest, context: APIContext<T>) => {
		const { searchParams } = new URL(request.url)
		const page = Math.max(1, parseInt(searchParams.get("page") || "1"))
		const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")))
		const skip = (page - 1) * limit

		const pagination: PaginationParams = { page, limit, skip }

		const createResponse: CreatePaginatedResponse = <TData>(
			data: TData[],
			totalCount: number
		) => createPaginatedResponse(data, totalCount, pagination.page, pagination.limit)

		const createPrismaResponse: CreatePaginatedPrismaResponse = async <TData>(
			model: PrismaModel<TData>,
			args: Record<string, unknown>,
			countArgs: Record<string, unknown> = {}
		) => {
			const { skip: _skip, take: _take, ...queryArgs } = args
			const defaultCountArgs =
				"where" in queryArgs && typeof queryArgs.where === "object"
					? { where: queryArgs.where as Record<string, unknown> }
					: {}
			const resolvedCountArgs =
				Object.keys(countArgs).length > 0 ? countArgs : defaultCountArgs

			const [data, totalCount] = await Promise.all([
				model.findMany({
					...queryArgs,
					skip: pagination.skip,
					take: pagination.limit,
				}),
				model.count(resolvedCountArgs),
			])

			return createResponse(data, totalCount)
		}

		const contextWithPagination = {
			...context,
			pagination,
			createPaginatedResponse: createResponse,
			createPaginatedPrismaResponse: createPrismaResponse,
		}

		return handler(
			request,
			contextWithPagination as APIContext<T & PaginationContextExtras>
		)
	}
}

export const createPaginatedResponse = <T>(
	data: T[],
	totalCount: number,
	page: number,
	limit: number
): PaginatedResponse<T> => {
	const skip = (page - 1) * limit
	return {
		data,
		totalCount,
		hasMore: skip + data.length < totalCount,
		page,
		limit,
	}
}
