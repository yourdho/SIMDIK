"use client"

import { useSidebar } from "./SidebarContext"
import { Button } from "@/components/ui/button"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"

export function SidebarTrigger() {
    const { isOpen, toggle } = useSidebar()

    return (
        <Button variant="ghost" size="icon" onClick={toggle} className="shrink-0 md:flex hidden">
            {isOpen ? <PanelLeftClose className="h-5 w-5" /> : <PanelLeftOpen className="h-5 w-5" />}
            <span className="sr-only">Toggle Sidebar</span>
        </Button>
    )
}
