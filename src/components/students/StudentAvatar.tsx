"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

interface StudentAvatarProps {
    name: string
    nis: string
    src?: string | null
    className?: string
    showDetails?: boolean
    avatarClassName?: string
}

export function StudentAvatar({
    name,
    nis,
    src,
    className,
    showDetails = true,
    avatarClassName
}: StudentAvatarProps) {
    const initials = name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2)

    return (
        <div className={cn("flex items-center gap-3", className)}>
            <Avatar className={cn("h-10 w-10 border-2 border-background shadow-sm rounded-xl", avatarClassName)}>
                <AvatarImage src={src || ""} alt={name} className="object-cover" />
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                    {initials}
                </AvatarFallback>
            </Avatar>
            {showDetails && (
                <div className="flex flex-col">
                    <span className="font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                        {name}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                        NIS: {nis}
                    </span>
                </div>
            )}
        </div>
    )
}
