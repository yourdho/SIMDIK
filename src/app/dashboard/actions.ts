"use server"

import { prisma } from "@/lib/prisma"

export async function getDashboardData() {
    try {
        const now = new Date()
        // Start of current month (00:00:00)
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

        // Fetch transactions for Chart (Income + Expense, this month)
        const transactions = await prisma.transaction.findMany({
            where: {
                createdAt: {
                    gte: startOfMonth,
                    lte: now
                }
            }
        })

        // Fetch Bills for Chart (New Bills Issued, this month)
        const bills = await prisma.bill.findMany({
            where: {
                createdAt: {
                    gte: startOfMonth,
                    lte: now
                }
            }
        })

        // Process Chart Data (1st to Today)
        const currentDay = now.getDate()
        const chartData = []

        for (let i = 1; i <= currentDay; i++) {
            const dateTx = transactions.filter(t => t.createdAt.getDate() === i)
            const dateBills = bills.filter(b => b.createdAt.getDate() === i)

            const dayIncome = dateTx
                .filter(t => t.type === 'IN')
                .reduce((sum, t) => sum + t.amount, 0)

            const dayExpense = dateTx
                .filter(t => t.type === 'OUT')
                .reduce((sum, t) => sum + t.amount, 0)

            const dayBills = dateBills.reduce((sum, b) => sum + b.amount, 0)

            chartData.push({
                day: i.toString(),
                date: `${i} ${now.toLocaleString('default', { month: 'short' })}`,
                income: dayIncome,
                expense: dayExpense,
                bills: dayBills
            })
        }

        // --- KPI Stats ---

        // 1. Total Income This Month (Real)
        const incomeThisMonth = transactions
            .filter(t => t.type === 'IN')
            .reduce((acc, curr) => acc + curr.amount, 0)

        // 2. Unpaid Bills (Total Arrears)
        const rawBills = await prisma.bill.findMany({
            where: {
                status: { not: "PAID" }
            },
            select: {
                amount: true,
                paidAmount: true
            }
        })
        const totalArrears = rawBills.reduce((acc, bill) => acc + (bill.amount - bill.paidAmount), 0)

        // 3. Total Students
        const totalStudents = await prisma.student.count()

        // 4. Today's Transactions
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const todaysTx = transactions.filter(t => t.createdAt >= todayStart)

        const incomeToday = todaysTx
            .filter(t => t.type === 'IN')
            .reduce((acc, t) => acc + t.amount, 0)

        const countToday = todaysTx.length

        return {
            chartData,
            stats: {
                incomeThisMonth,
                totalArrears,
                totalStudents,
                incomeToday,
                countToday
            }
        }
    } catch (error) {
        console.error("Dashboard Data Fetch Error:", error)
        return {
            chartData: [],
            stats: {
                incomeThisMonth: 0,
                totalArrears: 0,
                totalStudents: 0,
                incomeToday: 0,
                countToday: 0
            }
        }
    }
}

export async function getTeacherDashboardData(userId: string) {
    try {
        // Use select + _count instead of including all student records
        const teacher = await prisma.teacher.findFirst({
            where: { userId },
            select: {
                id: true,
                name: true,
                schedule: {
                    select: {
                        id: true,
                        dayOfWeek: true,
                        startTime: true,
                        endTime: true,
                        rombelId: true,
                        subject: { select: { name: true } },
                        rombel: {
                            select: {
                                name: true,
                                _count: { select: { student: true } }
                            }
                        }
                    }
                },
                _count: { select: { packages: true } }
            }
        })

        if (!teacher) return null;

        const now = new Date();
        const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
        const dayMap: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
        const dayOfWeek = dayMap[jakartaDayStr] ?? now.getDay()
        const todayDate = new Date(now.toLocaleDateString('en-CA'))

        const schedulesToday = teacher.schedule
            .filter(s => s.dayOfWeek === dayOfWeek)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

        const attendanceToday = await prisma.teacher_lesson_attendance.findMany({
            where: { teacherId: teacher.id, date: todayDate },
            select: { scheduleId: true }
        })
        const attendedSet = new Set(attendanceToday.map(a => a.scheduleId))

        const detailedSchedule = schedulesToday.map(s => ({
            id: s.id,
            subject: s.subject.name,
            rombel: s.rombel.name,
            startTime: s.startTime,
            endTime: s.endTime,
            hasAttended: attendedSet.has(s.id),
            studentCount: s.rombel._count.student
        }))

        // Use _count and Set for stats (no student records loaded)
        const rombelSet = new Set(teacher.schedule.map(s => s.rombelId))
        // Count unique students across all rombels via a single count query
        const totalStudents = await prisma.student.count({
            where: { rombelId: { in: [...rombelSet] } }
        })

        return {
            stats: {
                totalRombel: rombelSet.size,
                totalStudents,
                totalPackages: teacher._count.packages,
                schedulesTodayCount: schedulesToday.length,
                pendingAttendance: schedulesToday.length - attendanceToday.length
            },
            teacherName: teacher.name,
            todaySchedule: detailedSchedule
        }
    } catch (error) {
        console.error("Teacher Dashboard Data Fetch Error:", error);
        return null;
    }
}
export async function getAcademicInsights() {
    try {
        const activeSemester = await prisma.semester.findFirst({
            where: { isActive: true },
            include: { academicyear: true }
        })
        if (!activeSemester) return null

        const now = new Date()
        const twentyEightDaysAgo = new Date(now)
        twentyEightDaysAgo.setDate(now.getDate() - 28)

        // 1. Student Attendance Trends (Last 28 Days)
        const attendanceRecords = await prisma.attendance.findMany({
            where: {
                date: {
                    gte: twentyEightDaysAgo,
                    lte: now
                }
            }
        })

        const attendanceTrends = []
        for (let i = 27; i >= 0; i--) {
            const d = new Date(now)
            d.setDate(now.getDate() - i)
            d.setHours(0, 0, 0, 0)
            
            const dayRecords = attendanceRecords.filter(r => {
                const rDate = new Date(r.date)
                rDate.setHours(0, 0, 0, 0)
                return rDate.getTime() === d.getTime()
            })

            const present = dayRecords.filter(r => r.status === 'PRESENT').length
            const total = dayRecords.length || 1 // Avoid division by zero

            attendanceTrends.push({
                date: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
                present: (present / total) * 100,
                count: present
            })
        }

        // 2. Exam Scores & Top Students
        const examParticipations = await prisma.exam_participation.findMany({
            where: {
                status: { in: ['FINISHED', 'SUBMITTED'] },
                score: { not: null },
                session: {
                    semesterId: activeSemester.id
                }
            },
            include: {
                student: {
                    include: {
                        rombel: true
                    }
                },
                session: {
                    include: {
                        package: {
                            include: {
                                subject: true,
                                teacher: true
                            }
                        }
                    }
                }
            }
        })

        // Juara Umum (Top Students Overall)
        const studentScores: Record<string, { name: string, total: number, count: number, rombel: string, avg: number }> = {}
        examParticipations.forEach(p => {
            if (!studentScores[p.studentId]) {
                studentScores[p.studentId] = { 
                    name: p.student.name, 
                    total: 0, 
                    count: 0, 
                    rombel: p.student.rombel.name.trim(),
                    avg: 0
                }
            }
            studentScores[p.studentId].total += p.score || 0
            studentScores[p.studentId].count += 1
            studentScores[p.studentId].avg = studentScores[p.studentId].total / studentScores[p.studentId].count
        })

        const topStudents = Object.values(studentScores)
            .map(s => ({ ...s, avg: s.total / s.count }))
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 5)

        // 3. Most Popular Subjects (based on exam participation)
        const subjectInteractions: Record<string, number> = {}
        examParticipations.forEach(p => {
            const subName = p.session.package.subject.name.trim()
            subjectInteractions[subName] = (subjectInteractions[subName] || 0) + 1
        })
        const popularSubjects = Object.entries(subjectInteractions)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)

        // 4. Most Popular/Active Teachers
        const teacherInteractions: Record<string, number> = {}
        examParticipations.forEach(p => {
            const teacherName = p.session.package.teacher.name.trim()
            teacherInteractions[teacherName] = (teacherInteractions[teacherName] || 0) + 1
        })
        const popularTeachers = Object.entries(teacherInteractions)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)

        // 5. Punctual Teachers (Accuracy calculation per semester)
        // Use select instead of include to avoid loading full teacher objects
        const recentTeacherAtts = await prisma.teacher_lesson_attendance.findMany({
            where: { 
                schedule: {
                    rombel: { semesterId: activeSemester.id }
                }
            },
            select: {
                teacherId: true,
                checkIn: true,
                teacher: { select: { name: true } }
            }
        })

        const desktopTeacherStats: Record<string, { name: string, onTime: number, total: number, ratio: number }> = {}
        recentTeacherAtts.forEach(att => {
            if (!att.teacher) return
            if (!desktopTeacherStats[att.teacherId]) {
                desktopTeacherStats[att.teacherId] = { name: att.teacher.name, onTime: 0, total: 0, ratio: 0 }
            }
            desktopTeacherStats[att.teacherId].total++
            if (att.checkIn) desktopTeacherStats[att.teacherId].onTime++
            desktopTeacherStats[att.teacherId].ratio = desktopTeacherStats[att.teacherId].onTime / desktopTeacherStats[att.teacherId].total
        })

        const punctualTeachersTop = Object.values(desktopTeacherStats)
            .filter(t => t.total >= 1)
            .sort((a, b) => b.ratio - a.ratio || b.total - a.total)
            .slice(0, 5)

        // 6. Class Distribution (Donut Chart)
        const rombelStats = await prisma.rombel.findMany({
            include: {
                _count: {
                    select: { student: true }
                }
            }
        })
        const gradeDistribution: Record<string, number> = {}
        rombelStats.forEach(r => {
            const grade = r.name.trim().split(' ')[0] || "Lainnya"
            gradeDistribution[grade] = (gradeDistribution[grade] || 0) + r._count.student
        })
        const studentDistribution = Object.entries(gradeDistribution).map(([name, value]) => ({ name, value }))

        // 7. Diligent & Truant Students (Lesson Attendance per semester)
        // Use select for minimal data instead of full include
        const lessonAtts = await prisma.lessonattendance.findMany({
            where: {
                schedule: {
                    rombel: { semesterId: activeSemester.id }
                }
            },
            select: {
                studentId: true,
                status: true,
                student: {
                    select: { name: true, rombel: { select: { name: true } } }
                }
            }
        })

        const studentLessonStats: Record<string, { name: string, rombel: string, present: number, absent: number }> = {}
        lessonAtts.forEach(att => {
            if (!studentLessonStats[att.studentId]) {
                studentLessonStats[att.studentId] = {
                    name: att.student.name,
                    rombel: att.student.rombel.name.trim(),
                    present: 0,
                    absent: 0
                }
            }
            if (att.status === 'PRESENT' || att.status === 'LATE') {
                studentLessonStats[att.studentId].present += 1
            } else if (att.status === 'ALPA' || att.status === 'ABSENT') {
                studentLessonStats[att.studentId].absent += 1
            }
        })

        const diligentStudents = Object.values(studentLessonStats)
            .filter(s => s.present > 0)
            .sort((a, b) => b.present - a.present)
            .slice(0, 5)

        const truantStudents = Object.values(studentLessonStats)
            .filter(s => s.absent > 0)
            .sort((a, b) => b.absent - a.absent)
            .slice(0, 5)

        // 8. Summary Stats
        const totalAttendanceToday = await prisma.attendance.count({
            where: {
                date: {
                    gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                    lte: now
                },
                status: { in: ['PRESENT', 'LATE'] }
            }
        })

        const avgExamScore = examParticipations.length > 0
            ? examParticipations.reduce((acc, p) => acc + (p.score || 0), 0) / examParticipations.length
            : 0

        // 9. Best Students per Class/Major
        const allRombels = await prisma.rombel.findMany({
            where: { semesterId: activeSemester.id },
            include: {
                student: true
            }
        })

        const bestPerClass = allRombels.map(r => {
            const classStudentIds = r.student.map(s => s.id)
            
            // Best Score in this class
            const classScores = Object.entries(studentScores)
                .filter(([sid]) => classStudentIds.includes(sid))
                .sort((a, b) => b[1].avg - a[1].avg)
            
            const bestScore = classScores[0] ? {
                name: classScores[0][1].name,
                value: classScores[0][1].avg.toFixed(1)
            } : null

            // Best Attendance in this class
            const classAttendance = Object.entries(studentLessonStats)
                .filter(([sid]) => classStudentIds.includes(sid))
                .sort((a, b) => b[1].present - a[1].present)
            
            const bestAttendance = classAttendance[0] ? {
                name: classAttendance[0][1].name,
                value: classAttendance[0][1].present
            } : null

            return {
                rombelName: r.name.trim(),
                bestScore,
                bestAttendance
            }
        }).filter(item => item.bestScore || item.bestAttendance)

        return {
            attendanceTrends,
            topStudents,
            popularSubjects,
            popularTeachers,
            punctualTeachers: punctualTeachersTop.map(t => ({ name: t.name, count: t.total, ratio: t.ratio })),
            studentDistribution,
            diligentStudents,
            truantStudents,
            bestPerClass,
            summary: {
                attendanceToday: totalAttendanceToday,
                avgScore: avgExamScore.toFixed(1),
                activeStudents: await prisma.student.count(),
                totalTeachers: await prisma.teacher.count()
            },
            _cached: Date.now() // marker for debug
        }
    } catch (error) {
        console.error("Academic Insights Error:", error)
        return null
    }
}

export async function getCanteenDashboardData() {
    try {
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

        // 1. Sales Stats
        const salesThisMonth = await prisma.sale.findMany({
            where: {
                createdAt: { gte: startOfMonth }
            }
        })

        const totalSalesMonth = salesThisMonth.reduce((acc, s) => acc + s.totalAmount, 0)
        
        const salesToday = salesThisMonth.filter(s => s.createdAt >= startOfDay)
        const totalSalesToday = salesToday.reduce((acc, s) => acc + s.totalAmount, 0)
        const countSalesToday = salesToday.length

        // 2. Top Selling Products (This Month)
        const saleDetails = await prisma.saledetail.findMany({
            where: {
                sale: { createdAt: { gte: startOfMonth } }
            },
            include: {
                product: true
            }
        })

        const productStats: Record<string, { name: string, quantity: number, total: number }> = {}
        saleDetails.forEach(sd => {
            if (!productStats[sd.productId]) {
                productStats[sd.productId] = { name: sd.product.name, quantity: 0, total: 0 }
            }
            productStats[sd.productId].quantity += sd.quantity
            productStats[sd.productId].total += sd.subtotal
        })

        const topProducts = Object.values(productStats)
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)

        // 3. Recent Sales
        const recentSales = await prisma.sale.findMany({
            take: 8,
            orderBy: { createdAt: 'desc' },
            include: {
                student: true
            }
        })

        // 4. Low Stock Products
        const lowStockProducts = await prisma.product.findMany({
            where: { stock: { lte: 10 } },
            take: 5,
            orderBy: { stock: 'asc' }
        })

        return {
            stats: {
                totalSalesMonth,
                totalSalesToday,
                countSalesToday,
                lowStockCount: await prisma.product.count({ where: { stock: { lte: 5 } } }),
                totalProducts: await prisma.product.count()
            },
            topProducts,
            recentSales,
            lowStockProducts
        }
    } catch (error) {
        console.error("Canteen Dashboard Error:", error)
        return null
    }
}

export async function getStudentDesktopDashboardData(userId: string) {
    try {
        const student = await prisma.student.findFirst({
            where: { userId },
            include: {
                rombel: {
                    include: {
                        schedule: {
                            include: { subject: true, teacher: true }
                        }
                    }
                },
                bill: {
                    where: { status: { not: 'PAID' } },
                    orderBy: { dueDate: 'asc' }
                },
                exam_participation: {
                    where: { status: 'FINISHED' },
                    orderBy: { finishedAt: 'desc' },
                    take: 5,
                    include: {
                        session: {
                            include: { package: { include: { subject: true } } }
                        }
                    }
                }
            }
        })

        if (!student) return null

        // Today's schedule
        const now = new Date();
        const jakartaDayStr = new Intl.DateTimeFormat('en-US', { timeZone: (process.env.NEXT_PUBLIC_TIMEZONE || (process.env.NEXT_PUBLIC_TIMEZONE || 'Asia/Jakarta')), weekday: 'long' }).format(now)
        const dayMap: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
        const dayOfWeek = dayMap[jakartaDayStr] ?? now.getDay()
        const todaySchedule = (student.rombel?.schedule || [])
            .filter((s: any) => s.dayOfWeek === dayOfWeek)
            .sort((a: any, b: any) => a.startTime.localeCompare(b.startTime))

        // Financial Summary
        const unpaidAmount = student.bill.reduce((acc: number, b: any) => acc + (b.amount - b.paidAmount), 0)

        return {
            studentName: student.name,
            rombelName: student.rombel?.name || "N/A",
            todaySchedule: todaySchedule.map((s: any) => ({
                subject: s.subject.name,
                teacher: s.teacher?.name || "TBA",
                time: `${s.startTime} - ${s.endTime}`
            })),
            financials: {
                unpaidAmount,
                savingsBalance: student.savingsBalance,
                pendingBillsCount: student.bill.length
            },
            recentGrades: (student.exam_participation || []).map((p: any) => ({
                subject: p.session.package.subject.name,
                score: p.score,
                date: p.finishedAt
            }))
        }
    } catch (error) {
        console.error("Student Desktop Dashboard Error:", error)
        return null
    }
}

export async function getExecutiveDashboardData() {
    try {
        // Parallelize finance + academic (they are independent)
        const [finance, academic] = await Promise.all([
            getDashboardData(),
            getAcademicInsights()
        ])

        return {
            finance: finance?.stats,
            academic: academic?.summary,
            academicTrends: academic?.attendanceTrends,
            chartData: finance?.chartData
        }
    } catch (error) {
        console.error("Executive Dashboard Error:", error)
        return null
    }
}
