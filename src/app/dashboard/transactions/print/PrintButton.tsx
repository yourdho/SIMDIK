"use client"

export function PrintButton() {
    return (
        <button
            onClick={() => {
                window.print()
            }}
            className="bg-black text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-800 transition-colors cursor-pointer"
        >
            Print Laporan
        </button>
    )
}
