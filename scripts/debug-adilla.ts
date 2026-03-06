import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkScores() {
    const student = await prisma.student.findUnique({
        where: { nis: '26XATPH001' }
    })
    console.log("Student:", student?.name)

    const participation = await prisma.exam_participation.findFirst({
        where: { studentId: student?.id },
        include: {
            answers: {
                include: { question: true }
            }
        }
    })

    if (!participation) {
        console.log("No participation found")
        return
    }

    console.log("Status:", participation.status, "Score:", participation.score)

    for (const ans of participation.answers) {
        if (ans.question.type !== 'PG') continue

        let correctText = (ans.question.correctAnswer || '').trim().toUpperCase()
        const parsedIdx = parseInt(correctText, 10)
        let convertedCorrect = correctText
        if (!isNaN(parsedIdx)) {
            convertedCorrect = String.fromCharCode(65 + parsedIdx)
        }

        const answerText = (ans.answerText || '').trim().toUpperCase()
        const isCorrect = convertedCorrect === answerText

        console.log(`Q: ${ans.question.text?.substring(0, 30)}...`)
        console.log(`  Raw Correct: ${ans.question.correctAnswer}`)
        console.log(`  Converted Correct: ${convertedCorrect}`)
        console.log(`  Student Answer: ${ans.answerText}`)
        console.log(`  Is Correct? ${isCorrect}`)
        console.log(`  DB isCorrect: ${ans.isCorrect}`)
        console.log(`  -------`)
    }
}

checkScores().finally(() => prisma.$disconnect())
