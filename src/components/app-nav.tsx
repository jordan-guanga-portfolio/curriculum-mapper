import Link from 'next/link'

export function AppNav() {
  return (
    <nav className="border-b">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
        <Link href="/" className="font-semibold">Curriculum Mapper</Link>
        <Link href="/frameworks" className="text-sm text-muted-foreground hover:text-foreground">Frameworks</Link>
        <Link href="/coverage" className="text-sm text-muted-foreground hover:text-foreground">Coverage</Link>
      </div>
    </nav>
  )
}
