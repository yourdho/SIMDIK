import fs from 'fs'
import path from 'path'

const file = path.join(process.cwd(), 'src/components/layout/Sidebar.tsx')
let content = fs.readFileSync(file, 'utf8')

const oldFilter = `    // Filter based on role
    const menuGroups = userRole === 'SISWA'
        ? allGroups.filter(g => ["Main", "Akademik"].includes(g.groupLabel))
        : userRole === 'GURU'
            ? allGroups
                .filter(g => ["Main", "Akademik"].includes(g.groupLabel))
                .map(group => {
                    if (group.groupLabel === "Akademik") {
                        return {
                            ...group,
                            items: group.items
                                .filter(item => ["Jadwal Pelajaran", "Absensi KBM", "Kegiatan Belajar Mengajar (KBM)", "Bank Soal", "Hasil Ujian", "Ujian & Nilai"].includes(item.label))
                                .map(item => {
                                    if (item.label === "Absensi KBM") {
                                        return { ...item, label: "Kegiatan Belajar Mengajar (KBM)" }
                                    }
                                    return item
                                })
                        }
                    }
                    return group
                })
            : allGroups`

const newFilter = `    // User permissions from session (populated at login from role.permissions)
    const userPermissions: string[] = (session?.user as any)?.permissions ?? []
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN'

    // Helper: check if user has permission for a menu item
    const hasPermission = (perm?: string) => {
        if (!perm) return true // no permission required = always visible
        if (isSuperAdmin) return true // admin sees everything
        return userPermissions.includes(perm)
    }

    // Filter based on role + permissions
    const menuGroups = userRole === 'SISWA'
        ? allGroups.filter(g => ["Main", "Akademik"].includes(g.groupLabel))
        : userRole === 'GURU'
            ? allGroups
                .filter(g => ["Main", "Akademik"].includes(g.groupLabel))
                .map(group => {
                    if (group.groupLabel === "Akademik") {
                        return {
                            ...group,
                            items: group.items
                                .filter(item => ["Jadwal Pelajaran", "Absensi KBM", "Kegiatan Belajar Mengajar (KBM)", "Bank Soal", "Hasil Ujian", "Ujian & Nilai"].includes(item.label))
                                .map(item => {
                                    if (item.label === "Absensi KBM") {
                                        return { ...item, label: "Kegiatan Belajar Mengajar (KBM)" }
                                    }
                                    return item
                                })
                        }
                    }
                    return group
                })
            : // For all admin-level roles: filter each item by permission
              allGroups
                .map(group => ({
                    ...group,
                    items: (group.items as any[]).filter(item => hasPermission(item.permission))
                }))
                .filter(group => group.items.length > 0)`

if (!content.includes('Filter based on role')) {
    console.error('Old filter string not found!')
    process.exit(1)
}

const updated = content.replace(oldFilter, newFilter)
fs.writeFileSync(file, updated)
console.log('Sidebar.tsx permission filter applied!')
