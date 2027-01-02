import TableFilter from '../components/TableFilter';
import { useEffect, useRef, useState } from 'react';
import {useWorkspaceTable,TableCells} from '../components/WorkspaceTable';
import { Building2, Plus } from 'lucide-react';
import WorkspacePageHeader from '../components/WorkspacePageHeader';
import { ErrorMessage } from '../components/UI';
import MemberName from '../components/MemberName';
import { displayDate, type Lead, type Task, type Assignee } from '../lib/types';
import { demoCompanies, mergeCompanies, type Company } from '../lib/company-summary';
import type { Column } from '../components/WorkspaceTable';

type Page = { items: Company[]; nextCursor: string | null };

export default function CompaniesPage({ request, refreshKey, hidden, hiddenFields, demoLeads, demoTasks, assignees, viewer, timezone, onLeads, onAdd }: {
  request: (path: string) => Promise<Page>;
  refreshKey: number;
  hidden: boolean;
  demoLeads?: Lead[];
  demoTasks?: Task[];
  assignees: Assignee[];
  viewer?: string;
  timezone: string;
  hiddenFields: readonly string[];
  onLeads: (name: string) => void;
  onAdd?: (name: string) => void;
}) {
  const fields: Column[] = [['name','Company']];
  if (!hiddenFields.includes('name')) fields.push(['contactName','Contact']);
  fields.push(['leadCount','Leads']);
  if (!hiddenFields.includes('lastContactAt')) fields.push(['lastContactAt','Last call']);
  fields.push(['openTaskCount','Open tasks']);
  if (!hiddenFields.includes('assignedToUid')) fields.push(['owner','Owner']);
  if (onAdd) fields.push(['actions','Actions']);
  const table = useWorkspaceTable('companies', fields, 'name');
  const owners = new Map(assignees.map(person => [person.id, person.name]));
  function owner(row: Company) {
    if (row.multipleOwners) return 'Mixed owners';
    if (!row.assignedToUid) return 'Unassigned';
    return owners.get(row.assignedToUid) || (row.assignedToUid === viewer ? 'You' : 'Assigned');
  }
  function sortValue(row: Company, column: string) {
    return column === 'owner' ? owner(row) : row[column as keyof Company];
  }
  const [search, setSearch] = useState('');
  const [page, setPage] = useState<Page>({ items: [], nextCursor: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const generation = useRef(0);
  const params = new URLSearchParams({ view: 'summary' });
  if (search) params.set('search', search);
  const url = '/companies?' + params;

  useEffect(() => {
    const current = ++generation.current;
    setPage({ items: [], nextCursor: null });
    setError('');
    if (hidden) { setBusy(false); return; }
    if (demoLeads) {
      setBusy(false);
      setPage({ items: demoCompanies(demoLeads, demoTasks || [], search), nextCursor: null });
      return;
    }
    setBusy(true);
    request(url).then(result => { if (current === generation.current) setPage(result); })
      .catch(err => { if (current === generation.current) setError(err.message); })
      .finally(() => { if (current === generation.current) setBusy(false); });
    return () => { generation.current = current + 1; };
  }, [url, search, hidden, demoLeads, demoTasks, request, refreshKey, retry]);

  async function more() {
    if (busy || !page.nextCursor) return;
    const current = generation.current;
    setBusy(true); setError('');
    params.set('cursor', page.nextCursor);
    try {
      const result = await request('/companies?' + params);
      if (current === generation.current) setPage(previous => ({
        items: mergeCompanies(previous.items, result.items),
        nextCursor: result.nextCursor,
      }));
    } catch (err) {
      if (current === generation.current) setError((err as Error).message);
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }

  return <div className="page-body companies-page">
    <WorkspacePageHeader title="Companies" description="Find an organization and open its leads." />
    {hidden ? <p>The company field is hidden in workspace settings.</p> : <>
      <TableFilter label="Company name" placeholder="Filter by company name…" quickField="company"
        fields={[{id:'company',label:'Company name',operators:['startsWith'],unique:true}]}
        applied={search?[{field:'company',op:'startsWith',value:search}]:[]}
        onApply={terms=>setSearch(terms[0]?.value || '')}/>
      <div className="panel company-directory" aria-busy={busy} data-dtrum-mask="" data-dt-mask="">
        {table.toolbar}
        {table.render(table.sorted(page.items, sortValue).map(company=><tr key={company.key}>
            <TableCells columns={table.columns} cells={{
              name:<button className="text-button company-name" title={company.name} onClick={()=>onLeads(company.name)}><Building2 size={17}/><span className="worksheet-cell">{company.name}</span></button>,
              contactName: company.hasMoreLeads ? '—' : <span className="worksheet-cell" title={company.contactName || undefined}>{company.contactName || '—'}</span>,
              leadCount: <span>{company.hasMoreLeads ? '≥ ' : ''}{company.leadCount}</span>,
              lastContactAt: !company.hasMoreLeads && company.lastContactAt ? displayDate(company.lastContactAt, timezone) : '—',
              openTaskCount:<span>{company.hasMoreLeads ? '≥ ' : ''}{company.openTaskCount}</span>,
              owner: company.hasMoreLeads ? '—' : company.assignedToUid && owners.has(company.assignedToUid)
                ? <MemberName name={owner(company)} /> : <span className="worksheet-cell">{owner(company)}</span>,
              actions:onAdd && <button className="button" aria-label={'Add lead to '+company.name} onClick={()=>onAdd(company.name)}><Plus size={16}/>Add lead</button>
            }}/>
          </tr>))}
        {page.items.at(-1)?.hasMoreLeads && <p role="status">
          Counts marked ≥ are partial. Load more to finish the totals and see contact details.
        </p>}
        {!busy && !error && !page.items.length && <p>{search ? 'No companies match this name.' : 'Companies appear here when you add a company name to a lead.'}</p>}
        {busy && <p role="status">Loading companies…</p>}
        <ErrorMessage error={error} />
        {page.nextCursor ? <button className="button" disabled={busy} onClick={more}>{page.items.at(-1)?.hasMoreLeads ? 'Load more leads' : 'Load more companies'}</button>
          : error && <button className="button" onClick={() => setRetry(n => n + 1)}>Try again</button>}
      </div>
    </>}
  </div>;
}
