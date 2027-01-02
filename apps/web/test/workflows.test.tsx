import LeadFieldLayoutSettings from '../src/components/LeadFieldLayoutSettings';

import { LeadForm } from '../src/components/Forms';
import DashboardPage from '../src/features/DashboardPage';
import LeadScore from '../src/components/LeadScore';
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LeadBlade from "../src/components/LeadBlade";
import LeadFilters from "../src/components/LeadFilters";
import { emptyFilters } from "../src/components/LeadFilters";
import WorksheetLeads from "../src/components/WorksheetLeads";
import ImportPage from "../src/features/ImportPage";
import { defaultFieldOptions as config } from "../src/lib/field-options";
import type { Lead } from "../src/lib/types";
const lead = {
  id: "synthetic-a",
  name: "Synthetic contact",
  company: "Example",
  phone: "12025550100",
  email: "",
  stage: "New",
  version: 3,
  source: "Website",
  enquiryDate: "2026-10-30",
  location: "",
  zone: "",
  comments: "",
  assignedToUid: null,
  createdAt: "2026-10-30",
  doNotContact: false,
  needsReview: false,
} satisfies Lead;
describe('lead score evidence values', () => {
  it('omits points for unknown factors and shows unknown component totals', async () => {
    const request = vi.fn().mockResolvedValue({status:'Ready',score:null,fit:0,intent:0,penalty:0,knownFactors:0,totalFactors:1,factors:[{id:'unknown',label:'Synthetic unknown factor',state:'unknown',points:0}]});
    const {container} = render(<LeadScore leadId="synthetic" version={1} request={request} canRefresh={false} timezone="UTC" />);
    await screen.findByText('Synthetic unknown factor');
    expect(screen.getByText('Not recorded')).toBeInTheDocument();
    expect(container.querySelector('.score-factor-heading')?.textContent).toBe('Synthetic unknown factor');
    expect(container.querySelector('.score-factor-heading b')).toBeNull();
    expect([...container.querySelectorAll('.score-components b')].map(e=>e.textContent)).toEqual(['—','—','—']);
  });
  it('retains reported zero and positive points without negative-zero risk', async () => {
    const request = vi.fn().mockResolvedValue({status:'Ready',score:0,fit:0,intent:0,penalty:0,factors:[{id:'known-zero',label:'Synthetic zero factor',state:'not_met',points:0},{id:'known-positive',label:'Synthetic positive factor',state:'present',points:4}]});
    const {container} = render(<LeadScore leadId="synthetic" version={1} request={request} canRefresh={false} timezone="UTC" />);
    await screen.findByText('Synthetic zero factor');
    expect([...container.querySelectorAll('.score-factor-heading b')].map(e=>e.textContent)).toEqual(['0','+4']);
    expect([...container.querySelectorAll('.score-components b')].map(e=>e.textContent)).toEqual(['0','0','0']);
  });
});
describe("lead inspector", () => {
  it("supports expand, Escape and focus restoration on close", async () => {
    const user = userEvent.setup(),
      close = vi.fn(),
      expand = vi.fn();
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.focus();
    const { unmount } = render(
      <LeadBlade
        onClose={close}
        onExpand={expand}
        toolbar={<span>Actions</span>}
        identity={<h2>Synthetic</h2>}
        workflow={<span>New</span>}
      >
        <p>History</p>
      </LeadBlade>,
    );
    expect(
      screen.getByRole("complementary", { name: "Lead details" }),
    ).toHaveFocus();
    await user.click(
      screen.getByRole("button", { name: "Open full lead page" }),
    );
    expect(expand).toHaveBeenCalledOnce();
    await user.keyboard("{Escape}");
    expect(close).toHaveBeenCalledOnce();
    unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
  it("does not close a full-page lead on Escape", async () => {
    const close = vi.fn();
    render(
      <LeadBlade
        fullPage
        onClose={close}
        onExpand={vi.fn()}
        toolbar={null}
        identity={null}
        workflow={null}
      >
        History
      </LeadBlade>,
    );
    await userEvent.keyboard("{Escape}");
    expect(close).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Open full lead page" }),
    ).not.toBeInTheDocument();
  });
});
describe("lead filters", () => {
  it("keeps desktop draft changes private until Apply", async () => {
    const user = userEvent.setup(),
      apply = vi.fn();
    render(<LeadFilters config={config} sources={[]} applied={emptyFilters} onApply={apply} />);
    await user.click(screen.getByRole("combobox"));
    for(const name of ["Enquiry source","Contains"])await user.click(screen.getByRole('option',{name}));
    await user.type(screen.getByRole('combobox'),"Example");
    expect(apply).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Apply/ }));
    expect(apply).toHaveBeenCalledWith({...emptyFilters, filters:[{ field: "source", op: "contains", value: "Example" }]});
  });
  it("cancels mobile drafts, restores focus and applies Reset only on confirmation", async () => {
    const user = userEvent.setup(),
      apply = vi.fn(),
      applied = {...emptyFilters,stage:"New"};
    render(
      <LeadFilters mobile
        config={config}
        sources={["Website"]}
        applied={applied}
        onApply={apply}
      />,
    );
    const trigger = screen.getByRole("button", {
      name: "Filter leads, 1 active",
    });
    await user.click(trigger);
    await user.click(screen.getByRole("button",{name:"Edit Sales stage = New"}));
    await user.click(screen.getByRole("option",{name:"Won"}));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(apply).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    expect(screen.getByRole("button",{name:"Edit Sales stage = New"})).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(apply).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(apply).toHaveBeenCalledWith(emptyFilters);
  });
});
describe('workspace columns',()=>{
  it('numbers the displayed order and restores the same lead after a reorder', async () => {
    const user = userEvent.setup();
    const first = { ...lead, id: 'z', name: 'Zara' };
    const second = { ...lead, id: 'a', name: 'Ari' };
    const select = vi.fn();
    const sheet = (items: Lead[], selectedId: string | null = null) =>
      <WorksheetLeads leads={items} config={config} selectedId={selectedId} onSelect={select}/>;
    const {container, rerender} = render(sheet([first, second]));
    const numbers = () => Array.from(container.querySelectorAll('td.row-number'), cell => cell.textContent);
    expect(screen.getByRole('columnheader', { name: 'Serial number' }).textContent).toBe('Sl. No.');
    expect(numbers()).toEqual(['1', '2']);
    await user.click(container.querySelector('th[data-field=name] button')!);
    const name = screen.getByRole('button', {name: 'Zara'});
    expect(name.closest('tr')?.cells[0].textContent).toBe('2');
    await user.click(name);
    expect(select).toHaveBeenCalledWith(first);
    rerender(sheet([first, second], first.id));
    rerender(sheet([first, second, {...lead, name:'Beth'}]));
    expect(numbers()).toEqual(['1','2','3']);
    expect(container.querySelector('.returned-lead')).toBe(name.closest('tr'));
    expect(name.closest('tr')?.cells[0].textContent).toBe('3');
    expect(document.activeElement).toBe(name);
    rerender(sheet([first, second], first.id));
    rerender(sheet([second]));
    expect(container.querySelector('.returned-lead')).toBeNull();
  });
  it('sorts loaded rows, resizes from the keyboard and discards cancelled changes', async ()=>{
    const user=userEvent.setup();
    const {container}=render(<WorksheetLeads leads={[{...lead,id:'z',name:'Zara'},{...lead,id:'a',name:'Ari'}]} config={config} selectedId={null} onSelect={vi.fn()}/>);
    const name=container.querySelector('th[data-field=name]')!;
    await user.click(name.querySelector('button')!);
    expect(container.querySelector('tbody tr')?.textContent).toContain('Ari');
    const handle=name.querySelector<HTMLElement>('[role=slider]')!;
    const first=Number(handle.getAttribute('aria-valuenow'));
    handle.focus(); await user.keyboard('{ArrowRight}');
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(first+16);
    await user.keyboard('{Enter}');
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(first);
    const trigger=screen.getByRole('button',{name:/hidden columns/});
    await user.click(trigger);
    await user.click(screen.getByRole('button',{name:'Hide all'}));
    await user.keyboard('{Escape}');
    expect(container.querySelector('th[data-field=stage]')).toBeTruthy();
    expect(document.activeElement).toBe(trigger);
  });
  it('can hide, reorder and restore columns without enabling batch changes', async ()=>{
    const user=userEvent.setup();
    const {container}=render(<WorksheetLeads leads={[lead]} config={config} selectedId={null} onSelect={vi.fn()}/>);
    expect(screen.queryByText('Batch edit')).toBeNull();
    await user.click(screen.getByRole('button',{name:/hidden columns/}));
    await user.click(screen.getByRole('button',{name:/Hide Company/i}));
    await user.click(screen.getByRole('button',{name:'Apply'}));
    expect(container.querySelector('th[data-field="company"]')).toBeNull();
    await user.click(screen.getByRole('button',{name:/hidden columns/}));
    await user.click(screen.getByRole('button',{name:/Show Company/i}));
    await user.click(screen.getByRole('button',{name:/Move Company.* down/i}));
    await user.click(screen.getByRole('button',{name:'Apply'}));
    const headers = () => Array.from(container.querySelectorAll('th'), cell => cell.dataset.field);
    expect(headers().slice(1, 4)).toEqual(['name', 'phone', 'company']);
    await user.click(screen.getByRole('button',{name:/hidden columns/}));
    await user.click(screen.getByRole('button',{name:'Reset to default'}));
    await user.click(screen.getByRole('button',{name:'Apply'}));
    expect(headers().slice(1, 4)).toEqual(['name', 'company', 'phone']);
  });
});

describe("import mapping", () => {
  it("maps CSV columns and requires validation before committing", async () => {
    const user = userEvent.setup(),
      request = vi.fn(async (path: string) =>
        path === "/imports/preview"
          ? {
              id: "synthetic-job",
              formatVersion: 3,
              status: "Preview",
              total: 1,
              offset: 0,
              reviewOffset: 0,
              filename: "synthetic.csv",
              items: [],
            }
          : { items: [], nextCursor: null },
      );
    render(<ImportPage demo={false} request={request} onImported={vi.fn()} />);
    const file = new File(
      [
        "Customer name,Phone number,Email\nSynthetic,12025550100,synthetic@example.test",
      ],
      "synthetic.csv",
      { type: "text/csv" },
    );
    Object.defineProperty(file, "text", {
      value: async () =>
        "Customer name,Phone number,Email\nSynthetic,12025550100,synthetic@example.test",
    });
    await user.upload(screen.getByLabelText("Choose a workbook"), file);
    expect(
      await screen.findByRole("heading", { name: "Match your columns" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Customer name")).toHaveValue("0");
    await user.selectOptions(
      screen.getByLabelText("When records already exist"),
      "update",
    );
    await user.click(screen.getByRole("button", { name: /Validate records/ }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        "/imports/preview",
        "POST",
        expect.objectContaining({ duplicateMode: "update" }),
        expect.any(String),
      ),
    );
    expect(request.mock.calls.some(([path]) => path.includes("/commit"))).toBe(
      false,
    );
  });
  it("prevents workbook input for read-only collaborators", () => {
    render(
      <ImportPage
        demo={false}
        canWrite={false}
        request={vi.fn(async () => ({ items: [] }))}
        onImported={vi.fn()}
      />,
    );
    expect(
      screen.queryByLabelText("Choose a workbook"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Import history/ }),
    ).toBeInTheDocument();
  });
});

describe('Exact match filters',()=>{
 it.each([true,false])('preserves exact spelling on mobile=%s',async mobile=>{
  const user=userEvent.setup(),apply=vi.fn();
  render(<LeadFilters mobile={mobile} config={config} sources={['Website']} applied={emptyFilters} onApply={apply}/>);
  await user.click(mobile ? screen.getByRole('button',{name:'Filter leads'}) : screen.getByRole('combobox'));
  for(const name of ['Enquiry source','Exact match','Website'])await user.click(screen.getByRole('option',{name}));
  expect(apply).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button',{name:'Apply filters'}));
  expect(apply).toHaveBeenCalledWith({...emptyFilters,filters:[{field:'source',op:'exact',value:'Website'}]});
 });
});

describe('workbook field discovery',()=>{
 async function upload(user:ReturnType<typeof userEvent.setup>,csv:string){
  const file=new File([csv],'fields.csv',{type:'text/csv'});Object.defineProperty(file,'text',{value:async()=>csv});await user.upload(screen.getByLabelText('Choose a workbook'),file);
 }
 it('creates reviewed Admin text fields and imports literal values with comments',async()=>{
  const user=userEvent.setup();let current:typeof config={...config,customFields:[]};
  const request=vi.fn(async(path:string,method?:string,body?:any)=>{
   if(path==='/field-options'){if(method==='PATCH')current={...current,customFields:body.customFields,version:current.version+1};return current;}
   if(path==='/imports/preview')return{id:'new-fields',formatVersion:3,status:'Preview',filename:'fields.csv',total:1,offset:0,reviewOffset:0,items:[]};
   return{items:[],nextCursor:null};
  });
  render(<ImportPage demo={false} canManageFields config={current} request={request} onImported={vi.fn()}/>);
  await upload(user,'Customer name,Phone number,Product,Notes\nSynthetic,12025550100,0012,Original note');
  expect(await screen.findByText('Additional workbook fields')).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:/Create \/ reuse 1 fields/}));
  await waitFor(()=>expect(request.mock.calls.some(([p])=>p==='/imports/preview')).toBe(true));
  const field=current.customFields[0];expect(field.type).toBe('text');expect(field.label).toBe('Product');
  const input=request.mock.calls.find(([p])=>p==='/imports/preview')![2];expect(input.rows[0][field.id]).toBe('0012');expect(input.rows[0].importComments[0].notes).toBe('Original note');
 });
 it('blocks schema creation for non-admin importers and allows explicit exclusion',async()=>{
  const user=userEvent.setup(),request=vi.fn(async(_path:string)=>({items:[],nextCursor:null}));render(<ImportPage demo={false} request={request} onImported={vi.fn()}/>);
  await upload(user,'Customer name,Phone number,Product\nSynthetic,12025550100,0012');
  expect(await screen.findByRole('button',{name:/Create \/ reuse 1 fields/})).toHaveAttribute('aria-disabled','true');
  expect(screen.getByLabelText('New field name for column 3')).toBeDisabled();
  const section=screen.getByText('Additional workbook fields').closest('fieldset')!;await user.click(within(section).getByRole('checkbox'));
  expect(screen.getByRole('button',{name:/Validate records/})).toBeEnabled();expect(request.mock.calls.some(([p])=>p==='/field-options')).toBe(false);
 });
});


describe('personal dashboard categories',()=>{
 it('falls back from a hidden stage, saves the demo choice and drills through the selected field without AI calls',async()=>{
  localStorage.removeItem('salesdrone.demo.dashboard-field');
  const user=userEvent.setup(),request=vi.fn(async()=>({})),onCategory=vi.fn();
  render(<DashboardPage demo config={{...config,labels:{...config.labels,zone:'Delivery region'},customFields:[{id:'cf_campaign',label:'Campaign',type:'text',options:[],required:false,deleted:false}],hiddenFields:['stage']}} request={request} firstName="Explorer" timezone="UTC" sample={{leads:[{...lead,legacyStatus:'Quoted',source:'Website',zone:'North',customFields:{cf_campaign:'Spring'}}],tasks:[],activities:[]}} refreshKey={0} stageOrder={config.values.stage} onStage={vi.fn()} onCategory={onCategory} onTasks={vi.fn()} onLead={async()=>{}} onTask={async()=>{}}/>);
  const picker=await screen.findByLabelText('Dashboard visualization field');
  await waitFor(()=>expect(picker).toBeEnabled());
  expect(screen.getByRole('option',{name:'Sales stage'})).toBeInTheDocument();
  expect(screen.getByText('Showing Enquiry status · Saved for your account')).toBeInTheDocument();
  await user.selectOptions(picker,'stage');
  expect(await screen.findByRole('heading',{name:'Leads by Sales stage'})).toBeInTheDocument();
  expect(localStorage.getItem('salesdrone.demo.dashboard-field')).toBe('stage');
  await user.selectOptions(picker,'source');
  await waitFor(()=>expect(screen.getByText('Showing Enquiry source · Saved for your account')).toBeInTheDocument());
  expect(localStorage.getItem('salesdrone.demo.dashboard-field')).toBe('source');
  await user.click(screen.getByRole('button',{name:/Website: 1 leads/}));expect(onCategory).toHaveBeenCalledWith('source','Website',false);
  expect(screen.getByRole('heading',{name:'Leads by Enquiry source'})).toBeInTheDocument();
  await user.selectOptions(picker,'zone');
  expect(await screen.findByRole('heading',{name:'Leads by Delivery region'})).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:/North: 1 leads/}));expect(onCategory).toHaveBeenLastCalledWith('zone','North',false);
  await user.selectOptions(picker,'cf_campaign');
  expect(await screen.findByRole('heading',{name:'Leads by Campaign'})).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:/Spring: 1 leads/}));expect(onCategory).toHaveBeenLastCalledWith('cf_campaign','Spring',false);
  expect(localStorage.getItem('salesdrone.demo.dashboard-field')).toBe('cf_campaign');
  expect(request).not.toHaveBeenCalled();localStorage.removeItem('salesdrone.demo.dashboard-field');
 });
});

describe('import status destination',()=>{
 it('defaults to Enquiry status when Sales stage is hidden and lets the importer choose another available field',async()=>{
  const user=userEvent.setup(), request=vi.fn(async(path:string)=>path==='/imports/preview'?{id:'status-preview',formatVersion:3,status:'Preview',filename:'statuses.csv',total:1,offset:0,reviewOffset:0,items:[]}:{items:[],nextCursor:null});
  render(<ImportPage demo={false} config={{...config,hiddenFields:['stage']}} request={request} onImported={vi.fn()}/>);
  const csv='Customer name,Phone number,Status\nSynthetic,12025550100,Sent details on WA';const file=new File([csv],'status.csv',{type:'text/csv'});Object.defineProperty(file,'text',{value:async()=>csv});await user.upload(screen.getByLabelText('Choose a workbook'),file);
  const picker=await screen.findByLabelText('Status mapping field');expect(picker).toHaveValue('legacyStatus');expect(within(picker).queryByRole('option',{name:'Sales stage'})).not.toBeInTheDocument();
  expect(screen.getByLabelText('Map status Sent details on WA')).toHaveValue('Sent details on WA');
  await user.selectOptions(picker,'source');expect(screen.getByLabelText('Map status Sent details on WA')).toHaveValue('');
  await user.selectOptions(screen.getByLabelText('Map status Sent details on WA'),'Website');await user.click(screen.getByRole('button',{name:/Validate records/}));
  await waitFor(()=>expect(request).toHaveBeenCalledWith('/imports/preview','POST',expect.objectContaining({statusField:'source',statusMap:{'Sent details on WA':'Website'}}),expect.any(String)));
 });
});


describe('mapped status destinations',()=>{
 async function upload(user:ReturnType<typeof userEvent.setup>,csv:string){
  const file=new File([csv],'mapped.csv',{type:'text/csv'});Object.defineProperty(file,'text',{value:async()=>csv});await user.upload(screen.getByLabelText('Choose a workbook'),file);
 }
 it('lists already-mapped categories and requires explicit resolution and exclusion before preview',async()=>{
  const user=userEvent.setup(),request=vi.fn(async(path:string,_method?:string,_body?:any)=>path==='/imports/preview'?{id:'mapped-preview',formatVersion:3,status:'Preview',filename:'mapped.csv',total:1,offset:0,reviewOffset:0,items:[]}:{items:[],nextCursor:null});
  render(<ImportPage demo={false} config={{...config,labels:{...config.labels,zone:'Zone'},values:{...config.values,zone:['North','South']}}} request={request} onImported={vi.fn()}/>);
  await upload(user,'Customer name,Phone number,Status,Zone,Source\nSynthetic,12025550100,Sent details on WA,South,Website');
  const picker=await screen.findByLabelText('Status mapping field');
  expect(within(picker).getByRole('option',{name:'Zone'})).toBeEnabled();expect(within(picker).getByRole('option',{name:'Enquiry source'})).toBeEnabled();
  await user.selectOptions(picker,'zone');expect(screen.getByRole('button',{name:/Validate records/})).toHaveAttribute('aria-disabled','true');
  await user.click(screen.getByRole('button',{name:'Review existing column'}));expect(screen.getByLabelText('Workbook column for Zone')).toHaveFocus();
  await user.selectOptions(screen.getByLabelText('Workbook column for Zone'),'-1');
  expect(screen.getByRole('button',{name:/Create \/ reuse 1 fields/})).toHaveAttribute('aria-disabled','true');
  expect(request.mock.calls.some(([p])=>p==='/imports/preview')).toBe(false);
  await user.click(screen.getByLabelText('Import column 4: Zone as a field'));
  await user.selectOptions(screen.getByLabelText('Map status Sent details on WA'),'North');
  await user.click(screen.getByRole('button',{name:/Validate records/}));
  await waitFor(()=>expect(request).toHaveBeenCalledWith('/imports/preview','POST',expect.objectContaining({statusField:'zone',statusMap:{'Sent details on WA':'North'},rows:[expect.objectContaining({source:'Website',legacyStatus:'Sent details on WA'})]}),expect.any(String)));
  expect(request.mock.calls.find(([p])=>p==='/imports/preview')![2].rows[0]).not.toHaveProperty('zone');
  expect(request.mock.calls.some(([p])=>p==='/field-options')).toBe(false);
 });
 it('protects a custom status destination from automatic field reuse and preserves its original column under a reviewed new name',async()=>{
  const user=userEvent.setup();let current:typeof config={...config,customFields:[{id:'cf_region',label:'Delivery region',type:'text',options:[],required:false,deleted:false}]};
  const request=vi.fn(async(path:string,method?:string,body?:any)=>{if(path==='/field-options'){if(method==='PATCH')current={...current,customFields:body.customFields,version:current.version+1};return current;}return path==='/imports/preview'?{id:'custom-preview',formatVersion:3,status:'Preview',filename:'mapped.csv',total:1,offset:0,reviewOffset:0,items:[]}:{items:[],nextCursor:null};});
  render(<ImportPage demo={false} canManageFields config={current} request={request} onImported={vi.fn()}/>);
  await upload(user,'Customer name,Phone number,Status,Delivery region\nSynthetic,12025550100,Sent details on WA,Original region');
  await user.selectOptions(await screen.findByLabelText('Status mapping field'),'cf_region');
  await user.selectOptions(screen.getByLabelText('Workbook column for Delivery region'),'-1');
  expect(screen.getByText(/An additional field would reuse Delivery region/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:/Create \/ reuse 1 fields/})).toHaveAttribute('aria-disabled','true');
  await user.click(screen.getByRole('button',{name:'Review additional field'}));expect(screen.getByLabelText('New field name for column 4')).toHaveFocus();
  await user.clear(screen.getByLabelText('New field name for column 4'));await user.type(screen.getByLabelText('New field name for column 4'),'Previous region');
  await user.click(screen.getByRole('button',{name:/Create \/ reuse 1 fields/}));
  await waitFor(()=>expect(request.mock.calls.some(([p])=>p==='/imports/preview')).toBe(true));
  const preserved=current.customFields.find(f=>f.label==='Previous region')!;
  expect(request.mock.calls.find(([p])=>p==='/imports/preview')![2]).toMatchObject({statusField:'cf_region',rows:[{[preserved.id]:'Original region',legacyStatus:'Sent details on WA'}]});
  expect(request.mock.calls.find(([p])=>p==='/imports/preview')![2].rows[0]).not.toHaveProperty('cf_region');
 });
});

it('rejects destination reuse from fresh field configuration before any schema or preview write',async()=>{
 const user=userEvent.setup();
 const initial:typeof config={...config,customFields:[{id:'cf_region',label:'Delivery region',type:'text',options:[],required:false,deleted:false}]};
 const current={...initial,version:2,customFields:[{...initial.customFields[0],label:'Legacy region'}]};
 const request=vi.fn(async(path:string,_method?:string)=>path==='/field-options'?current:{items:[],nextCursor:null});
 render(<ImportPage demo={false} canManageFields config={initial} request={request} onImported={vi.fn()}/>);
 const csv='Customer name,Phone number,Status,Legacy region,Product\nSynthetic,12025550100,Quoted,Original region,0012';
 const file=new File([csv],'fresh.csv',{type:'text/csv'});Object.defineProperty(file,'text',{value:async()=>csv});await user.upload(screen.getByLabelText('Choose a workbook'),file);
 await user.selectOptions(await screen.findByLabelText('Status mapping field'),'cf_region');
 await user.click(screen.getByRole('button',{name:/Create \/ reuse 2 fields/}));
 expect(await screen.findByText(/An additional field would reuse the status destination/)).toHaveAttribute('role','alert');
 expect(request.mock.calls).not.toContainEqual(['/field-options','PATCH',expect.anything()]);
 expect(request.mock.calls.some(([p,m])=>p==='/field-options'&&m==='PATCH')).toBe(false);
 expect(request.mock.calls.some(([p])=>p==='/imports/preview')).toBe(false);
});

describe('archive restore policy and confirmation',()=>{
 it('readers can view retained leads without a restore action',async()=>{
  const {default:Archives}=await import('../src/features/ArchivedLeadsSettings');
  const request=vi.fn().mockResolvedValue({items:[{...lead,archived:true}],nextCursor:null});
  render(<Archives request={request}/>);await screen.findByText(lead.name);expect(screen.queryByRole('button',{name:'Restore lead'})).not.toBeInTheDocument();
 });
 it('cancellation does not write; confirmation sends the current version and removes only the restored card',async()=>{
  const {default:Archives}=await import('../src/features/ArchivedLeadsSettings');
  const request=vi.fn().mockImplementation(async(path:string)=>path.startsWith('/archived-leads')?{items:[{...lead,archived:true}],nextCursor:null}:{...lead,archived:false});
  const refreshed=vi.fn();const user=userEvent.setup();
  render(<Archives request={request} canRestore onRestored={refreshed}/>);
  await user.click(await screen.findByRole('button',{name:'Restore lead'}));await user.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Cancel'}));expect(request).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button',{name:'Restore lead'}));await user.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Confirm restore'}));
  await screen.findByText('No archived leads');expect(request).toHaveBeenCalledWith('/leads/'+lead.id+'/restore','POST',{expectedVersion:lead.version});expect(refreshed).toHaveBeenCalledTimes(1);
 });
});

describe('configured enquiry form order', () => {
  it('places a custom field between built-in fields and saves a phone-only contact', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { container } = render(<LeadForm config={{
      ...config,
      fieldOrder: ['phone', 'cf_product', 'name'],
      customFields: [{ id: 'cf_product', label: 'Product', type: 'text', options: [], required: false, deleted: false }],
    }} onSave={onSave} onCancel={vi.fn()} />);
    const fields = [...container.querySelectorAll('.form-grid [name]')];
    expect(fields.slice(0, 3).map((field) => field.getAttribute('name'))).toEqual(['phone', 'custom:cf_product', 'name']);
    const source = screen.getByRole('combobox', { name: 'Enquiry source' });
    expect(source).toHaveValue('');
    await user.selectOptions(source, 'Website');
    await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '+12025550147');
    await user.click(screen.getByRole('button', { name: 'Create enquiry' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: '', phone: '+12025550147', source: 'Website' }), expect.any(String)));
  });
});

it('offers an eligible teammate only on the Admin new enquiry form', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  const assignment = {
    creatorUid: 'admin', loading: false, error: '',
    members: [
      { id: 'admin', name: 'Creator', active: true, leadAssignable: true },
      { id: 'rep', name: 'Eligible teammate', active: true, leadAssignable: true },
      { id: 'inactive', name: 'Unavailable teammate', active: false, leadAssignable: false },
    ],
  };
  const { rerender } = render(<LeadForm admin assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
  const picker = screen.getByRole('combobox', { name: 'Assign to' });
  expect(picker).toHaveValue('');
  expect(within(picker).queryByRole('option', { name: 'Unavailable teammate' })).not.toBeInTheDocument();
  await user.selectOptions(picker, 'rep');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Enquiry source' }), 'Website');
  await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '+12025550147');
  await user.click(screen.getByRole('button', { name: 'Create enquiry' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ assignedToUid: 'rep' }), expect.any(String),
  ));
  rerender(<LeadForm assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
  expect(screen.queryByRole('combobox', { name: 'Assign to' })).not.toBeInTheDocument();
});

it('opens saved Product selections and submits several selected choices', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<LeadForm lead={{ ...lead, customFields: { cf_products: 'Panel' } }} config={{
    ...config,
    customFields: [{ id: 'cf_products', label: 'Products', type: 'multiSelect', options: ['Panel', 'Trim'], required: true, deleted: false }],
  }} onSave={onSave} onCancel={vi.fn()} />);
  const panel = screen.getByRole('checkbox', { name: 'Panel' });
  expect(panel).toBeChecked();
  await user.click(panel);
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await screen.findByText('Choose at least one option for Products.');
  expect(onSave).not.toHaveBeenCalled();
  await user.click(panel);
  await user.click(screen.getByRole('checkbox', { name: 'Trim' }));
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ customFields: { cf_products: ['Panel', 'Trim'] } }), expect.any(String),
  ));
});

describe('lead layout settings', () => {
  it('saves header choices independently from field order', async () => {
    const user = userEvent.setup();
    const request = vi.fn().mockResolvedValue({ ...config, version: 2, headerFields: ['location'] });
    const onChanged = vi.fn();
    render(<LeadFieldLayoutSettings mode="header" config={{ ...config, fieldOrder: ['location', 'name'] }}
      request={request} onChanged={onChanged} />);
    await user.click(screen.getByRole('checkbox', { name: 'City / location' }));
    await user.click(screen.getByRole('button', { name: 'Save lead header' }));
    await screen.findByText('Saved.');
    expect(request).toHaveBeenCalledWith('/field-options', 'PATCH', {
      expectedVersion: config.version, values: config.values, headerFields: ['location'],
    });
    expect(onChanged).toHaveBeenCalledOnce();
  });
});

describe('Edit lead', () => {
  const assignment = {
    members: [{ id: 'rep', name: 'Maya', active: true, leadAssignable: true }],
    creatorUid: 'admin', loading: false, error: '',
  };

  it('saves assignment, contact restriction and details in one versioned update', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { rerender } = render(<LeadForm admin lead={lead} assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
    const owner = screen.getByRole('combobox', { name: 'Assigned to' });
    expect(owner.closest('.form-grid')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save assignment' })).toBeNull();
    await user.selectOptions(owner, 'rep');
    await user.click(screen.getByRole('switch', { name: 'Do not contact' }));
    const save = screen.getByRole('button', { name: 'Save changes' });
    await user.click(save);
    expect(onSave).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Reason for no contact'), '  Requested  ');
    rerender(<LeadForm admin lead={{...lead, version: 7}} assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
    await user.click(save);
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      name: lead.name, expectedVersion: 3, assignedToUid: 'rep', doNotContact: true,
      suppressionReason: 'Requested',
    }), expect.any(String));
  });

  it('omits unchanged permissions and preserves an unavailable owner until explicitly cleared', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const current = { ...lead, assignedToUid: 'previous', doNotContact: true, suppressionReason: 'Requested' };
    const { rerender } = render(<LeadForm lead={current} assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
    expect(screen.queryByRole('combobox', { name: 'Assigned to' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('assignedToUid');
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('doNotContact');
    rerender(<LeadForm admin lead={current} assignment={assignment} onSave={onSave} onCancel={vi.fn()} />);
    const owner = screen.getByRole('combobox', { name: 'Assigned to' });
    expect(owner).toHaveValue('previous');
    await user.selectOptions(owner, '');
    await user.click(screen.getByRole('switch', { name: 'Do not contact' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({
      assignedToUid: null, doNotContact: false, suppressionReason: '',
    }), expect.any(String));
  });

  it('keeps archive independent of save and requires a separate confirmation', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(), onArchive = vi.fn().mockRejectedValueOnce(new Error('Refresh before archiving'));
    render(<LeadForm lead={lead} onSave={onSave} onArchive={onArchive} onCancel={vi.fn()} />);
    const open = screen.getByRole('button', { name: 'Archive lead' });
    await user.click(open);
    await user.click(screen.getByRole('button', { name: 'Keep lead' }));
    expect(onArchive).not.toHaveBeenCalled();
    await user.click(open);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive lead' }));
    expect(onArchive).toHaveBeenCalledWith(lead);
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('Refresh before archiving');
    expect(onSave).not.toHaveBeenCalled();
  });
});
