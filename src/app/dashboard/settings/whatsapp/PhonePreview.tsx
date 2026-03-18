import React from "react";

export function PhonePreview({ text, name = "Siswa/Wali Murid", time = "10:24" }: {
    text: string;
    name?: string;
    time?: string;
}) {
    // Basic formatting for preview variables
    const preview = text
        .replace(/{{nama}}/g, "Ahmad Fauzi")
        .replace(/{{status}}/g, "HADIR")
        .replace(/{{jam}}/g, "07:15")
        .replace(/{{tgl}}/g, new Date().toLocaleDateString('id-ID'))
        .replace(/{{total}}/g, "Rp 15.000")
        .replace(/{{tipe}}/g, "Setoran")
        .replace(/{{jumlah}}/g, "Rp 50.000")
        .replace(/{{saldo}}/g, "Rp 250.000");

    // Render WA bold (*text*) as <strong>
    const formatWA = (str: string) => {
        return str.split('\n').map((line, i, arr) => {
            const parts = line.split(/(\*[^*]+\*)/);
            return (
                <span key={i}>
                    {parts.map((p, j) =>
                        p.startsWith('*') && p.endsWith('*')
                            ? <strong key={j}>{p.slice(1, -1)}</strong>
                            : <span key={j}>{p}</span>
                    )}
                    {i < arr.length - 1 && <br />}
                </span>
            );
        });
    };

    return (
        <div className="flex flex-col items-center gap-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Live Preview</p>
            {/* Phone frame */}
            <div className="relative w-[240px] h-[460px] bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-slate-400/50 border-[6px] border-slate-800 overflow-hidden flex-shrink-0 transition-transform hover:scale-[1.02]">
                {/* Dynamic island */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-5 bg-slate-900 rounded-full z-10" />
                {/* Screen */}
                <div className="absolute inset-0 bg-[#efeae2] flex flex-col">
                    {/* WA Header */}
                    <div className="bg-[#075e54] text-white px-3 pt-9 pb-2.5 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-black text-slate-600 shrink-0">
                            {name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold leading-none truncate">{name}</p>
                            <p className="text-[9px] text-green-200 mt-0.5 tracking-tighter italic">online</p>
                        </div>
                    </div>
                    {/* Chat area */}
                    <div className="flex-1 overflow-y-auto p-2">
                        {text ? (
                            <div className="flex justify-start pt-2">
                                <div className="bg-white rounded-lg rounded-tl-none px-2.5 py-1.5 max-w-[88%] shadow-sm text-[10px] text-slate-800 leading-relaxed relative">
                                    {/* Bubble tail */}
                                    <div className="absolute top-0 -left-1.5 w-0 h-0 border-t-[8px] border-t-white border-l-[8px] border-l-transparent" />
                                    <div className="whitespace-pre-wrap break-words">{formatWA(preview)}</div>
                                    <div className="flex justify-end items-center gap-1 mt-1">
                                        <span className="text-[8px] text-slate-400 italic">{time}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-[9px] text-slate-400 text-center px-4 font-bold uppercase italic tracking-widest opacity-50">Tulis pesan untuk melihat preview</p>
                            </div>
                        )}
                    </div>
                    {/* WA Input bar */}
                    <div className="bg-[#f0f2f5] px-2 py-3 flex items-center gap-1.5">
                        <div className="flex-1 bg-white rounded-full h-8 flex items-center px-4 border border-slate-200">
                            <span className="text-[8px] text-slate-300 italic">Ketik pesan...</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-[#00a884] flex items-center justify-center shadow-lg shadow-emerald-500/20">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
            {/* Home bar */}
            <div className="w-20 h-1.5 bg-slate-700/20 rounded-full mt-2" />
        </div>
    );
}
