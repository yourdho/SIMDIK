import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function recalculateScores() {
    console.log("Recalculating all participations...")
    const participations = await prisma.exam_participation.findMany({
        include: {
            answers: true,
            session: {
                include: {
                    package: {
                        include: { questions: true }
                    }
                }
            }
        }
    })

    for (const participation of participations) {
        if (!participation.session) continue

        const allQuestions = participation.session.package.questions
        const pgQuestions = allQuestions.filter((q: any) => q.type === 'PG')

        let totalScore = 0
        let totalWeight = 0

        for (const q of pgQuestions) {
            totalWeight += q.weight || 1
        }

        for (const q of pgQuestions) {
            const studentAns = participation.answers.find((a: any) => a.questionId === q.id)
            if (studentAns) {
                let correctText = (q.correctAnswer || '').trim().toUpperCase()
                const parsedIdx = parseInt(correctText, 10)
                if (!isNaN(parsedIdx)) {
                    correctText = String.fromCharCode(65 + parsedIdx)
                }

                const answerText = (studentAns.answerText || '').trim().toUpperCase()
                const isCorrect = correctText === answerText
                if (isCorrect) totalScore += (q.weight || 1)

                await prisma.student_answer.update({
                    where: { id: studentAns.id },
                    data: { isCorrect, score: isCorrect ? (q.weight || 1) : 0 }
                })
            }
        }

        const finalScore = totalWeight > 0 ? (totalScore / totalWeight) * 100 : 0

        await prisma.exam_participation.update({
            where: { id: participation.id },
            data: { score: finalScore }
        })

        console.log(`Updated participation ID ${participation.id} (Score: ${finalScore})`)
    }
}

recalculateScores().then(() => {
    console.log("Done recalibrating.")
    prisma.$disconnect()
})
