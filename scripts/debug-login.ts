import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const username = 'markanassyidiks'
    const password = 'password123'
    
    console.log(`Checking user: ${username}`)
    
    const user = await prisma.user.findUnique({
        where: { username },
        include: { role: true }
    })

    if (!user) {
        console.log(`❌ User not found in DB.`)
        return
    }

    console.log(`✅ User found: ${user.name}`)
    console.log(`Role: ${user.role.name}`)
    
    const isMatch = await bcrypt.compare(password, user.password)
    console.log(`Password Match: ${isMatch ? '✅ MATCH' : '❌ WRONG PASSWORD'}`)
    
    if (!isMatch) {
      console.log(`Debug Password Hash: ${user.password}`)
    }
}

main().catch(console.error).finally(() => prisma.$disconnect())
