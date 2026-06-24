import Link from 'next/link'
import { Card } from '@/components/ui/card'

export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Curriculum Mapper</h1>
      <p className="text-muted-foreground">Standards alignment for high school courses.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/frameworks"><Card className="p-4 hover:bg-accent">Frameworks &amp; CCSS import →</Card></Link>
        <Link href="/coverage"><Card className="p-4 hover:bg-accent">Coverage matrix →</Card></Link>
      </div>
    </div>
  )
}
