/* eslint-disable @next/next/no-img-element */
import { User } from "lucide-react"

export function StudentCard({ student }: { student: any }) {
    const schoolName = "SMK NEGERI 1 INDONESIA"
    const isSMK = ["X", "XI", "XII"].includes(student.rombel?.class?.name || "");
    const major = isSMK ? "REKAYASA PERANGKAT LUNAK" : "UMUM";
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${student.nis}`

    return (
        <div
            className="bg-white border text-black relative shadow-sm overflow-hidden box-border"
            style={{
                width: '85.60mm',
                height: '53.98mm',
                borderRadius: '3.18mm',
                borderWidth: '1px',
                borderColor: '#e5e7eb',
            }}
        >
            {/* Header Background */}
            <div className="absolute top-0 left-0 w-full h-[10mm] bg-[#0f172a] flex items-center px-[4mm]">
                <div className="flex items-center gap-[2mm] w-full">
                    <div className="w-[5mm] h-[5mm] rounded-sm bg-white/10 flex items-center justify-center shrink-0">
                        <User className="text-white w-[3mm] h-[3mm]" />
                    </div>
                    <div className="leading-none text-white">
                        <p className="font-bold text-[8pt] tracking-widest uppercase">KARTU PELAJAR</p>
                        <p className="text-[5pt] font-light tracking-wide opacity-80 uppercase">{schoolName}</p>
                    </div>
                </div>
            </div>

            {/* Content Body */}
            <div className="absolute top-[10mm] left-0 w-full h-[43.98mm] p-[3mm] flex gap-[3mm]">
                {/* Photo Area */}
                <div className="w-[20mm] h-[27mm] bg-white border border-gray-200 rounded-[1.5mm] flex items-center justify-center overflow-hidden shrink-0 self-start mt-[1.5mm] shadow-sm">
                    {student.photo ? (
                        <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="flex flex-col items-center gap-1 opacity-20">
                            <User className="w-[8mm] h-[8mm] text-gray-400" />
                            <span className="text-[4pt] font-bold text-gray-400">FOTO</span>
                        </div>
                    )}
                </div>

                {/* Details */}
                <div className="flex-1 z-10 pt-[2mm] space-y-[1.5mm]">
                    <div className="border-b border-gray-100 pb-[1mm]">
                        <p className="text-[4pt] text-gray-500 uppercase font-bold tracking-wider">NAMA</p>
                        <p className="font-bold text-[8pt] leading-tight text-black truncate uppercase">{student.name}</p>
                    </div>
                    <div className="space-y-[1.5mm]">
                        <div>
                            <p className="text-[4pt] text-gray-500 uppercase font-bold tracking-wider">NIS</p>
                            <p className="font-mono text-[8pt] font-bold text-black">{student.nis}</p>
                        </div>
                        <div>
                            <p className="text-[4pt] text-gray-500 uppercase font-bold tracking-wider">JURUSAN</p>
                            <p className="text-[7pt] font-bold text-black uppercase leading-tight">
                                {major}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* QR Code */}
            <div className="absolute bottom-[3mm] right-[3mm]">
                <img src={qrUrl} alt="QR" className="w-[14mm] h-[14mm] mix-blend-multiply" />
            </div>

            {/* Decoration */}
            <div className="absolute bottom-0 left-0 w-full h-[2mm] bg-[#0f172a]" />
            <div className="absolute bottom-0 right-0 w-[40mm] h-[40mm] bg-blue-500/5 rounded-full translate-x-[15mm] translate-y-[15mm] -z-0" />
        </div>
    )
}
