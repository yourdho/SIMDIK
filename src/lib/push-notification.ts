import webpush from 'web-push'

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    'mailto:admin@cahayaqolbu.sch.id',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )
}

export async function sendPushNotification(subscription: string, title: string, body: string, icon?: string, url?: string) {
  try {
    const sub = JSON.parse(subscription)
    const payload = JSON.stringify({
      title,
      body,
      icon: icon || '/logo.png',
      data: { url: url || '/mobile-siswa' }
    })

    await webpush.sendNotification(sub, payload)
    return { success: true }
  } catch (error) {
    console.error('Push error:', error)
    return { success: false, error }
  }
}
