import { loadCourseDetail } from '@/lib/ui-data/server'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  const detail = await loadCourseDetail(courseId)
  const c = detail.coverage
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{c.courseName}</h1>
        <p className="text-muted-foreground">{c.subjectName || '—'} · {c.year}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4"><div className="text-sm text-muted-foreground">Taught</div><div className="text-2xl font-semibold">{c.taught}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Untaught</div><div className="text-2xl font-semibold">{c.untaught}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Assessed</div><div className="text-2xl font-semibold">{c.assessed}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Unassessed</div><div className="text-2xl font-semibold">{c.unassessed}</div></Card>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">Gaps — untaught standards</h2>
          <div className="flex flex-wrap gap-1">
            {detail.untaughtCodes.length === 0 ? <span className="text-muted-foreground">None 🎉</span>
              : detail.untaughtCodes.map((code) => <Badge key={code} variant="destructive">{code}</Badge>)}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Gaps — taught but unassessed</h2>
          <div className="flex flex-wrap gap-1">
            {detail.unassessedCodes.length === 0 ? <span className="text-muted-foreground">None 🎉</span>
              : detail.unassessedCodes.map((code) => <Badge key={code} variant="outline">{code}</Badge>)}
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Export outline (copy into Schoology)</h2>
        <pre className="overflow-x-auto rounded-md border bg-muted p-4 text-sm whitespace-pre-wrap">{detail.outlinePlain}</pre>
      </div>
    </div>
  )
}
