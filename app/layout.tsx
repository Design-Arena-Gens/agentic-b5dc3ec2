import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Background Remover - Free AI Tool',
  description: 'Remove backgrounds from images instantly with AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
