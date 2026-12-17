export interface PaginationOptions {
  page: number;
  limit: number;
  skip: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export const parsePagination = (
  query: Record<string, unknown>,
  allowedSortFields: string[] = ['createdAt', 'updatedAt'],
  defaultSort = 'createdAt'
): PaginationOptions => {
  const page = Math.max(1, Number(query.page || 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit || 20) || 20));
  const skip = (page - 1) * limit;

  const requestedSort = typeof query.sortBy === 'string' ? query.sortBy : defaultSort;
  const sortBy = allowedSortFields.includes(requestedSort) ? requestedSort : defaultSort;
  const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

  return { page, limit, skip, sortBy, sortOrder };
};
