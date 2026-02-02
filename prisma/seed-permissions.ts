import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Seeding permissions and updating roles...')

    // Define permissions
    const permissions = [
        { name: 'view_dashboard', description: 'View admin dashboard' },
        { name: 'manage_users', description: 'Create, edit, delete users' },
        { name: 'manage_students', description: 'Manage student records' },
        { name: 'manage_bills', description: 'Create and manage bills' },
        { name: 'manage_transactions', description: 'View and verify transactions' },
        { name: 'manage_sales', description: 'Create and manage sales' },
        { name: 'manage_products', description: 'Manage product inventory' },
        { name: 'manage_attendance', description: 'Manage student attendance' },
        { name: 'manage_academic', description: 'Manage academic data (schedules, grades)' },
        { name: 'view_reports', description: 'View financial and academic reports' },
        { name: 'manage_settings', description: 'Manage school settings' },
        { name: 'view_mobile_student', description: 'Access mobile student dashboard' },
        { name: 'view_mobile_guru', description: 'Access mobile teacher dashboard' },
    ]

    // Create permissions
    for (const perm of permissions) {
        // @ts-ignore - Permission model exists but types not updated
        await prisma.permission.upsert({
            where: { name: perm.name },
            update: {},
            create: perm,
        })
    }

    console.log('✅ Permissions created')

    // Update roles with permissions and dashboardLayout
    const roles = [
        {
            name: 'ADMIN',
            dashboardLayout: 'ADMIN',
            permissions: [
                'view_dashboard',
                'manage_users',
                'manage_students',
                'manage_bills',
                'manage_transactions',
                'manage_sales',
                'manage_products',
                'manage_attendance',
                'manage_academic',
                'view_reports',
                'manage_settings',
            ],
        },
        {
            name: 'OPERATOR',
            dashboardLayout: 'ADMIN',
            permissions: [
                'view_dashboard',
                'manage_students',
                'manage_bills',
                'manage_transactions',
                'manage_sales',
                'manage_attendance',
            ],
        },
        {
            name: 'GURU',
            dashboardLayout: 'MOBILE_GURU',
            permissions: [
                'view_dashboard',
                'view_mobile_guru',
                'manage_attendance',
                'manage_academic',
            ],
        },
        {
            name: 'SISWA',
            dashboardLayout: 'MOBILE_STUDENT',
            permissions: ['view_mobile_student'],
        },
    ]

    for (const role of roles) {
        // @ts-ignore - Permission model exists but types not updated
        const permissionRecords = await prisma.permission.findMany({
            where: { name: { in: role.permissions } },
        })

        // @ts-ignore - Permission relation exists but types not updated
        await prisma.role.upsert({
            where: { name: role.name },
            update: {
                dashboardLayout: role.dashboardLayout,
                permissions: {
                    set: permissionRecords.map((p: any) => ({ id: p.id })),
                },
            } as any,
            create: {
                name: role.name,
                dashboardLayout: role.dashboardLayout,
                permissions: {
                    connect: permissionRecords.map((p: any) => ({ id: p.id })),
                },
            } as any,
        })
    }

    console.log('✅ Roles updated with permissions and dashboardLayout')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
