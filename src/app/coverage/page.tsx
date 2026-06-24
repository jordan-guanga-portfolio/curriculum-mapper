import Link from 'next/link'
import { loadCoverageMatrix } from '@/lib/ui-data/server'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export const dynamic = 'force-dynamic'

export default async function CoveragePage() {
  const matrix = await loadCoverageMatrix()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Coverage Matrix</h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead><TableHead>Subject</TableHead><TableHead>Year</TableHead>
            <TableHead className="text-right">Taught</TableHead><TableHead className="text-right">Untaught</TableHead>
            <TableHead className="text-right">Assessed</TableHead><TableHead className="text-right">Unassessed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.length === 0 ? (
            <TableRow><TableCell colSpan={7} className="text-muted-foreground">No courses yet.</TableCell></TableRow>
          ) : matrix.map((r) => (
            <TableRow key={r.courseId}>
              <TableCell className="font-medium"><Link className="underline" href={`/courses/${r.courseId}`}>{r.courseName}</Link></TableCell>
              <TableCell>{r.subjectName || '—'}</TableCell>
              <TableCell>{r.year}</TableCell>
              <TableCell className="text-right">{r.taught}</TableCell>
              <TableCell className="text-right">{r.untaught}</TableCell>
              <TableCell className="text-right">{r.assessed}</TableCell>
              <TableCell className="text-right">{r.unassessed}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
