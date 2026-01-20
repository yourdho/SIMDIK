import Link from "next/link"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PaginationProps {
    currentPage: number
    totalPages: number
    baseUrl: string
    searchParams?: Record<string, string | undefined>
}

export function Pagination({ currentPage, totalPages, baseUrl, searchParams = {} }: PaginationProps) {
    if (totalPages <= 1) return null

    const buildUrl = (page: number) => {
        const params = new URLSearchParams()

        // Add all existing search params
        Object.entries(searchParams).forEach(([key, value]) => {
            if (value && value !== 'all') {
                params.set(key, value)
            }
        })

        // Add page param
        if (page > 1) {
            params.set('page', page.toString())
        }

        const queryString = params.toString()
        return queryString ? `${baseUrl}?${queryString}` : baseUrl
    }

    // Calculate page numbers to show
    const getPageNumbers = () => {
        const delta = 2 // Number of pages to show on each side of current page
        const range = []
        const rangeWithDots = []

        for (
            let i = Math.max(2, currentPage - delta);
            i <= Math.min(totalPages - 1, currentPage + delta);
            i++
        ) {
            range.push(i)
        }

        if (currentPage - delta > 2) {
            rangeWithDots.push(1, '...')
        } else {
            rangeWithDots.push(1)
        }

        rangeWithDots.push(...range)

        if (currentPage + delta < totalPages - 1) {
            rangeWithDots.push('...', totalPages)
        } else if (totalPages > 1) {
            rangeWithDots.push(totalPages)
        }

        return rangeWithDots
    }

    const pageNumbers = getPageNumbers()

    return (
        <div className="flex items-center justify-center gap-1">
            {/* First Page */}
            <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                asChild
                disabled={currentPage === 1}
            >
                <Link href={buildUrl(1)}>
                    <ChevronsLeft className="h-4 w-4" />
                </Link>
            </Button>

            {/* Previous Page */}
            <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                asChild
                disabled={currentPage === 1}
            >
                <Link href={buildUrl(currentPage - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                </Link>
            </Button>

            {/* Page Numbers */}
            {pageNumbers.map((pageNum, idx) => {
                if (pageNum === '...') {
                    return (
                        <span key={`dots-${idx}`} className="px-2 text-muted-foreground">
                            ...
                        </span>
                    )
                }

                const page = pageNum as number
                const isActive = page === currentPage

                return (
                    <Button
                        key={page}
                        variant={isActive ? "default" : "outline"}
                        size="icon"
                        className={`h-9 w-9 rounded-lg font-bold ${isActive ? 'shadow-md' : ''
                            }`}
                        asChild={!isActive}
                        disabled={isActive}
                    >
                        {isActive ? (
                            <span>{page}</span>
                        ) : (
                            <Link href={buildUrl(page)}>{page}</Link>
                        )}
                    </Button>
                )
            })}

            {/* Next Page */}
            <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                asChild
                disabled={currentPage === totalPages}
            >
                <Link href={buildUrl(currentPage + 1)}>
                    <ChevronRight className="h-4 w-4" />
                </Link>
            </Button>

            {/* Last Page */}
            <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                asChild
                disabled={currentPage === totalPages}
            >
                <Link href={buildUrl(totalPages)}>
                    <ChevronsRight className="h-4 w-4" />
                </Link>
            </Button>
        </div>
    )
}
