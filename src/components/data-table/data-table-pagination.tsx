import { Table } from "@tanstack/react-table";
import { PaginationControls } from "@/components/ui/pagination-controls";

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  totalRows?: number;
  pageSizeOptions?: number[];
  className?: string;
}

/**
 * Adapter tipis untuk TanStack Table yang mendelegasikan seluruh tampilan
 * ke komponen reusable tunggal `PaginationControls`.
 */
export function DataTablePagination<TData>({
  table,
  totalRows,
  pageSizeOptions = [10, 20, 30, 50],
  className,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const totalCount = totalRows ?? table.getFilteredRowModel().rows.length;

  return (
    <PaginationControls
      currentPage={pageIndex + 1}
      totalPages={table.getPageCount() || 1}
      totalItems={totalCount}
      pageSize={pageSize}
      selectedCount={selectedCount}
      pageSizeOptions={pageSizeOptions}
      onPageChange={(page) => table.setPageIndex(page - 1)}
      onPageSizeChange={(nextSize) => table.setPageSize(nextSize)}
      className={className}
    />
  );
}
