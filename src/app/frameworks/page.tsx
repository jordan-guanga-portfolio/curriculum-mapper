import { listFrameworkSummaries } from '@/lib/ui-data/server'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { importFrameworksAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function FrameworksPage() {
  const frameworks = await listFrameworkSummaries()
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Frameworks</h1>
        <form action={importFrameworksAction}>
          <Button type="submit">Import standards frameworks</Button>
        </form>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Name</TableHead><TableHead>Source</TableHead><TableHead>Subject</TableHead><TableHead className="text-right">Elements</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {frameworks.length === 0 ? (
            <TableRow><TableCell colSpan={4} className="text-muted-foreground">No frameworks yet — click &quot;Import standards frameworks&quot;.</TableCell></TableRow>
          ) : frameworks.map((f) => (
            <TableRow key={f.id}>
              <TableCell className="font-medium">{f.name}</TableCell>
              <TableCell><Badge variant="secondary">{f.source}</Badge></TableCell>
              <TableCell>{f.subject ?? '—'}</TableCell>
              <TableCell className="text-right">{f.elementCount}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
