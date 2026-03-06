import React from 'react';
import { Badge } from "@/components/ui/badge";
import parse from 'html-react-parser';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

// Gunakan require untuk menghindari error SSR dengan DOMPurify
const DOMPurify = typeof window !== 'undefined' ? require('dompurify') : null;

interface PrintPreviewProps {
    pkg: any;
    questions: any[];
    schoolProfile: any;
}

export const PrintPreview = React.forwardRef<HTMLDivElement, PrintPreviewProps>(
    ({ pkg, questions, schoolProfile }, ref) => {

        // Helper untuk membersihkan HTML
        const cleanHTML = (htmlOptions: string) => {
            if (!htmlOptions) return "";
            if (typeof window === 'undefined' || !DOMPurify) return htmlOptions;
            try {
                return DOMPurify.sanitize(htmlOptions);
            } catch (e) {
                return htmlOptions;
            }
        };

        return (
            <div ref={ref} className="bg-white p-8 min-h-screen font-serif text-black print:p-0 print:w-full text-sm">
                <style type="text/css" media="print">
                    {`
                        @import url('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css');
                        @page { size: legal; margin: 10mm; }
                        body { -webkit-print-color-adjust: exact; font-family: 'Times New Roman', Times, serif; font-size: 11pt; }
                        .page-break { page-break-before: always; }
                        .no-break { page-break-inside: avoid; }
                        h1 { font-size: 16pt !important; }
                        h2, h3 { font-size: 13pt !important; }
                        h4 { font-size: 11pt !important; }
                        .prose p { margin-top: 0.25em !important; margin-bottom: 0.25em !important; }
                        .question-container { margin-bottom: 0.75rem !important; }
                        sub { vertical-align: sub; font-size: smaller; }
                        sup { vertical-align: super; font-size: smaller; }
                    `}
                </style>

                {/* --- KOP SURAT SEKOLAH --- */}
                <div className="border-b-4 border-black pb-3 mb-6 flex justify-between items-center relative">
                    {/* Logo Kiri (bisa disesuaikan jika ada logo dinas) */}
                    <div className="w-20 h-20 shrink-0 flex items-center justify-center">
                        {schoolProfile?.logo ? (
                            <img src={schoolProfile.logo} className="max-w-full max-h-full object-contain grayscale" alt="Logo Sekolah" />
                        ) : (
                            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-black">LOGO</div>
                        )}
                    </div>

                    {/* Tulisan Tengah */}
                    <div className="flex-1 text-center px-2">
                        <h2 className="text-lg font-bold uppercase tracking-wide leading-tight">PEMERINTAH PROVINSI {schoolProfile?.province ? schoolProfile.province.toUpperCase() : "JAWA BARAT"}</h2>
                        <h2 className="text-lg font-bold uppercase tracking-wide leading-tight">DINAS PENDIDIKAN DAN KEBUDAYAAN</h2>
                        <h1 className="text-xl font-black uppercase tracking-widest mt-0.5 mb-0.5">{schoolProfile?.name || "NAMA SEKOLAH"}</h1>
                        <p className="text-xs">
                            {schoolProfile?.address || ""}
                            {schoolProfile?.village && `, Ds. ${schoolProfile.village}`}
                            {schoolProfile?.district && `, Kec. ${schoolProfile.district}`}
                            {schoolProfile?.city && `, ${schoolProfile.city}`}
                        </p>
                        <p className="text-xs">
                            Telepon: {schoolProfile?.phone || "-"} | Email: {schoolProfile?.email || "-"} | Website: {schoolProfile?.website || "-"}
                        </p>
                    </div>

                    {/* Logo Kanan (bisa dihapus atau diganti logo Tut Wuri Handayani) */}
                    <div className="w-20 h-20 shrink-0 invisible">
                        {/* Biarkan kosong untuk menyeimbangkan layout teks di tengah */}
                    </div>
                </div>

                {/* --- JUDUL UJIAN & IDENTITAS --- */}
                <div className="text-center mb-6">
                    <h3 className="font-bold uppercase underline decoration-2 underline-offset-4">{pkg.title}</h3>
                    <p className="font-semibold mt-1">TAHUN PELAJARAN {pkg.academicyear?.name || ".........."} / {pkg.semester?.name || ".........."}</p>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 mb-6 text-sm font-semibold">
                    <div className="flex">
                        <span className="w-32">Mata Pelajaran</span>
                        <span className="mr-2">:</span>
                        <span className="flex-1 font-normal">{pkg.subject?.name || "-"}</span>
                    </div>
                    <div className="flex">
                        <span className="w-32">Hari / Tanggal</span>
                        <span className="mr-2">:</span>
                        <span className="flex-1 font-normal">{format(new Date(), "EEEE, dd MMMM yyyy", { locale: id })}</span>
                    </div>
                    <div className="flex">
                        <span className="w-32">Kelas / Tingkat</span>
                        <span className="mr-2">:</span>
                        <span className="flex-1 font-normal">{pkg.schoolLevel?.name || "-"} {pkg.grade ? `- ${pkg.grade}` : ""}</span>
                    </div>
                    <div className="flex">
                        <span className="w-32">Waktu</span>
                        <span className="mr-2">:</span>
                        <span className="flex-1 font-normal">............................... Menit</span>
                    </div>
                    {/* Kotak Nama (Menyamping) */}
                    <div className="border border-black p-2 col-span-2 mt-2 no-break">
                        <div className="flex gap-4">
                            <div className="flex-1 flex">
                                <span className="w-24 font-bold">Nama</span>
                                <span className="mr-2">:</span>
                                <span className="flex-1 border-b border-dotted border-black"></span>
                            </div>
                            <div className="flex-1 flex">
                                <span className="w-24 font-bold">No. Peserta</span>
                                <span className="mr-2">:</span>
                                <span className="flex-1 border-b border-dotted border-black"></span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-xs italic mb-4">
                    <span className="font-bold underline">Petunjuk Umum:</span>
                    <ol className="list-decimal pl-4 mt-0.5 space-y-0.5">
                        <li>Isikan identitas Anda ke dalam Lembar Jawaban yang tersedia.</li>
                        <li>Periksa dan bacalah soal-soal sebelum Anda menjawabnya.</li>
                        <li>Laporkan kepada pengawas ujian apabila terdapat lembar soal yang kurang jelas, rusak, atau tidak lengkap.</li>
                        <li>Periksalah pekerjaan Anda sebelum diserahkan kepada pengawas ujian.</li>
                    </ol>
                </div>

                <hr className="border-t-2 border-black mb-8" />

                {/* --- SOAL PILIHAN GANDA --- */}
                {questions.filter(q => q.type === 'PG').length > 0 && (
                    <div className="mb-6">
                        <h4 className="font-bold text-base mb-2 uppercase">A. Pilihlah salah satu jawaban yang paling tepat!</h4>
                        <div className="space-y-2">
                            {questions.filter(q => q.type === 'PG').map((q, index) => {
                                let opts: string[] = [];
                                try {
                                    opts = JSON.parse(q.options || "[]");
                                } catch (e) { }

                                return (
                                    <div key={q.id} className="flex gap-2 no-break question-container">
                                        <div className="font-bold">{index + 1}.</div>
                                        <div className="flex-1">
                                            {/* Teks Soal */}
                                            <div className="mb-1 prose max-w-none text-black prose-p:my-1 prose-img:max-w-[300px] prose-img:my-1" dir="auto">
                                                {parse(cleanHTML(q.text))}
                                            </div>
                                            {/* Media Tambahan Jika Ada */}
                                            {q.mediaUrl && (
                                                <div className="mb-1">
                                                    <img src={q.mediaUrl} alt="Media Soal" className="max-w-[250px] h-auto border border-gray-300" />
                                                </div>
                                            )}
                                            {/* Opsi Jawaban */}
                                            <div className="grid grid-cols-1 gap-0.5 mt-1">
                                                {opts.map((opt, oIndex) => (
                                                    <div key={oIndex} className="flex gap-1.5 items-start">
                                                        <span className="font-bold">{String.fromCharCode(65 + oIndex)}.</span>
                                                        <div className="flex-1 prose max-w-none text-black prose-p:my-0" dir="auto">
                                                            {parse(cleanHTML(opt))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* --- SOAL ESSAY --- */}
                {questions.filter(q => q.type === 'ESSAY').length > 0 && (
                    <div className="mt-8">
                        <h4 className="font-bold text-base mb-2 uppercase">B. Jawablah pertanyaan-pertanyaan di bawah ini dengan singkat dan tepat!</h4>
                        <div className="space-y-2">
                            {questions.filter(q => q.type === 'ESSAY').map((q, index) => (
                                <div key={q.id} className="flex gap-2 no-break question-container">
                                    <div className="font-bold">{index + 1}.</div>
                                    <div className="flex-1">
                                        <div className="mb-1 prose max-w-none text-black prose-p:my-1 prose-img:max-w-[300px] prose-img:my-1" dir="auto">
                                            {parse(cleanHTML(q.text))}
                                        </div>
                                        {q.mediaUrl && (
                                            <div className="mb-1">
                                                <img src={q.mediaUrl} alt="Media Soal" className="max-w-[250px] h-auto border border-gray-300" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* --- FOOTER / TTD PENGESAHAN --- */}
                <div className="mt-8 pt-4 no-break flex justify-end">
                    <div className="text-center w-64">
                        <p>Mengetahui,</p>
                        <p className="mb-20">Kepala Sekolah / Guru Mata Pelajaran</p>
                        <p className="font-bold underline">_________________________</p>
                        <p className="text-sm">NIP. </p>
                    </div>
                </div>

            </div>
        )
    }
)

PrintPreview.displayName = "PrintPreview";
