import { useEffect, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import './styles.css'

const PAGE_W = 794, PAGE_H = 1123
const GST_NO = '33DCAPM7202P1ZI'
const num = (v) => parseFloat(v) || 0
const fmt = (n) => num(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const uid = () => Date.now() + Math.random()
const UNITS = { sqft: 'Sq. Ft', rft: 'Running Ft', nos: 'Nos', kg: 'Kgs' }
const qty = (r) => (r.unit === 'sqft' ? num(r.len) * num(r.wid) : num(r.len))
const amount = (r) => qty(r) * num(r.rate)

// rows allowed per page (without / with the summary block)
const P1_ROWS = 9, P1_WITH_SUMMARY = 5, NEXT_ROWS = 12, NEXT_WITH_SUMMARY = 7

function buildPages(rows) {
  const chunks = []
  for (let i = 0, first = true; i < rows.length || first; first = false) {
    const cap = first ? P1_ROWS : NEXT_ROWS
    chunks.push({ rows: rows.slice(i, i + cap), start: i })
    i += cap
  }
  const last = chunks[chunks.length - 1]
  const cap = chunks.length === 1 ? P1_WITH_SUMMARY : NEXT_WITH_SUMMARY
  if (last.rows.length > cap) chunks.push({ rows: [], start: rows.length, summaryOnly: true })
  chunks[chunks.length - 1].summary = true
  return chunks
}

function blank() {
  const n = Number(localStorage.getItem('ba_qno') || 1)
  const t = new Date()
  const date = `${String(t.getDate()).padStart(2, '0')}/${String(t.getMonth() + 1).padStart(2, '0')}/${t.getFullYear()}`
  return {
    quoteNo: 'BA-' + String(n).padStart(4, '0'), date,
    client: '', subject: '',
    showHsn: true, igst: false, discount: '',
    rows: [{ id: 1, hsn: '', desc: '', unit: 'sqft', len: '', wid: '', rate: '' }],
    materials: [{ id: 1, text: '' }],
    thanks: 'Thank you for your business! We are excited to work with your company!',
    regards: 'S. Mohan Babu',
    terms: [
      'GST 18% Extra.',
      'Advance Payment: 70% of the total amount is to be paid in advance upon acceptance of this quotation.',
      'Post-Delivery Payment: 20% of the total amount is to be paid after the delivery of the materials.',
      'Final Payment: 10% of the total amount is to be paid upon the completion of the work.',
      'The estimated time for completion of the work is 20 days from the date of advance payment receipt.',
    ].map((text, i) => ({ id: 100 + i, text })),
  }
}

function AutoText({ value, onChange, className = '', placeholder = '' }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.style.height = 'auto'
    ref.current.style.height = ref.current.scrollHeight + 'px'
  }, [value])
  return <textarea ref={ref} rows={1} placeholder={placeholder} className={className} value={value} onChange={(e) => onChange(e.target.value)} />
}

const Svg = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)
const PinIcon = () => <Svg><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Svg>
const PhoneIcon = () => <Svg><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></Svg>
const MailIcon = () => <Svg><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></Svg>

function Sheet({ scale, children, first }) {
  return (
    <div className="page-wrap" style={{ width: PAGE_W * scale, height: PAGE_H * scale }}>
      <div className="sheet" style={{ transform: `scale(${scale})` }}>
        <div className="strip" />
        <div className="body">{children}</div>
        <div className="footer">
          <div className="f-item"><span className="f-icon"><PinIcon /></span><span>No. 263/1, R.K.R School Near,<br />Tiruppur Main Road,<br />Udumalpet</span></div>
          <div className="f-item"><span className="f-icon"><PhoneIcon /></span><span>9843433038<br />9095189898</span></div>
          <div className="f-item"><span className="f-icon"><MailIcon /></span><span>info.brightfabricators@gmail.com</span></div>
        </div>
      </div>
    </div>
  )
}

function Header({ d, set, first }) {
  return (
    <>
      <div className={first ? 'band' : 'band slim'}>
        <img src="/logo.png" className="logo" alt="Bright Associates" />
        {!first && <div className="contd">Quotation No: {d.quoteNo} (contd.)</div>}
      </div>
      {first && (
        <>
          <h1 className="title">Quotation</h1>
          <div className="meta">
            <div className="to">
              <b>To:</b>
              <AutoText value={d.client} onChange={(v) => set('client', v)} placeholder="Customer name & address" />
            </div>
            <div className="qn">
              <label>Quote No: <input value={d.quoteNo} onChange={(e) => set('quoteNo', e.target.value)} /></label>
            </div>
          </div>
          <div className="meta2">
            <label>DATE: <input value={d.date} onChange={(e) => set('date', e.target.value)} /></label>
            <span>GST NO: {GST_NO}</span>
          </div>
          <div className="sub"><b>SUB:</b> <input placeholder="Subject" value={d.subject} onChange={(e) => set('subject', e.target.value)} /></div>
        </>
      )}
    </>
  )
}

function Table({ d, chunk, setRow, delRow, addRow, isLast }) {
  return (
    <>
      <table className="items">
        <thead>
          <tr>
            <th style={{ width: 52 }}>S.NO</th>
            {d.showHsn && <th style={{ width: 76 }} className="small">HSN/ SAC</th>}
            <th>PARTICULARS</th>
            <th style={{ width: 138 }}>RATE</th>
            <th style={{ width: 120 }}>SUB TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {chunk.rows.map((r, k) => {
            const q = qty(r)
            return (
              <tr key={r.id}>
                <td className="c ctr">{String(chunk.start + k + 1).padStart(2, '0')}</td>
                {d.showHsn && <td className="c"><input className="ctr small" value={r.hsn} onChange={(e) => setRow(r.id, 'hsn', e.target.value)} /></td>}
                <td className="c">
                  <AutoText value={r.desc} onChange={(v) => setRow(r.id, 'desc', v)} className="bold" placeholder="Item description" />
                  <div className="dims">
                    <input className="n" placeholder="0" value={r.len} onChange={(e) => setRow(r.id, 'len', e.target.value)} />
                    {r.unit === 'sqft' && <><span>x</span><input className="n" placeholder="0" value={r.wid} onChange={(e) => setRow(r.id, 'wid', e.target.value)} /></>}
                    <span>= {+q.toFixed(2)}</span>
                    <select value={r.unit} onChange={(e) => setRow(r.id, 'unit', e.target.value)}>
                      {Object.entries(UNITS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                </td>
                <td className="c rate">
                  <div className="small">PER {UNITS[r.unit]} RATE</div>
                  <div><input className="n" placeholder="0" value={r.rate} onChange={(e) => setRow(r.id, 'rate', e.target.value)} /> Rs</div>
                </td>
                <td className="c amt">
                  {fmt(amount(r))}
                  <button className="del no-print" title="Delete row" onClick={() => delRow(r.id)}>×</button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {isLast && <button className="add no-print" onClick={addRow}>+ Add row</button>}
    </>
  )
}

function Summary({ d, set, calc }) {
  return (
    <div className="bottom">
      <div className="acct">
        <h3>ACCOUNT DETAILS:</h3>
        <table><tbody>
          <tr><td>NAME:</td><td>BRIGHT ASSOCIATES</td></tr>
          <tr><td>A/C TYPE:</td><td>CURRENT ACCOUNT</td></tr>
          <tr><td>A/C NUMBER:</td><td>120311500011666</td></tr>
          <tr><td>IFSC CODE:</td><td>KVBL0001203</td></tr>
          <tr><td>BRANCH:</td><td>UDUMALPET</td></tr>
        </tbody></table>
      </div>
      <div className="sum">
        <div className="srow"><span className="chip head">TOTAL SUMMARY</span></div>
        <div className="srow"><span className="chip">SUB TOTAL</span><span className="val">{fmt(calc.sub)}</span></div>
        <div className="srow"><span className="chip">DISCOUNT (₹)</span>
          <span className="val">(-) <input className="n" value={d.discount} onChange={(e) => set('discount', e.target.value)} /></span></div>
        <div className="srow"><span className="chip">TAXABLE AMOUNT</span><span className="val">{fmt(calc.taxable)}</span></div>
        {d.igst ? (
          <div className="srow"><span className="chip">IGST (18%)</span><span className="val">{fmt(calc.taxable * 0.18)}</span></div>
        ) : (
          <>
            <div className="srow"><span className="chip">CGST (9%)</span><span className="val">{fmt(calc.taxable * 0.09)}</span></div>
            <div className="srow"><span className="chip">SGST (9%)</span><span className="val">{fmt(calc.taxable * 0.09)}</span></div>
          </>
        )}
        <div className="srow"><span className="chip">TOTAL AMOUNT</span><span className="val strong">{fmt(calc.total)}</span></div>
      </div>
    </div>
  )
}

function ListEditor({ items, onChange, onDelete, onAdd, numbered, addLabel }) {
  return (
    <>
      {items.map((it, i) => (
        <div className={numbered ? 'mrow' : 'trow'} key={it.id}>
          {numbered ? <span className="c ctr">{String(i + 1).padStart(2, '0')}</span> : <span>•</span>}
          <AutoText placeholder="Type here" value={it.text} onChange={(v) => onChange(it.id, v)} className={numbered ? 'bold' : ''} />
          <button className="del no-print" onClick={() => onDelete(it.id)}>×</button>
        </div>
      ))}
      <button className="add no-print" onClick={onAdd}>{addLabel}</button>
    </>
  )
}

export default function App() {
  const [d, setD] = useState(blank)
  const [scale, setScale] = useState(1)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 16) / PAGE_W))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))
  const setRow = (id, k, v) => set('rows', d.rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)))
  const delRow = (id) => set('rows', d.rows.filter((r) => r.id !== id))
  const addRow = () => set('rows', [...d.rows, { id: uid(), hsn: d.rows[0]?.hsn || '', desc: '', unit: 'sqft', len: 0, wid: 0, rate: 0 }])
  const listOps = (key) => ({
    onChange: (id, text) => set(key, d[key].map((x) => (x.id === id ? { ...x, text } : x))),
    onDelete: (id) => set(key, d[key].filter((x) => x.id !== id)),
    onAdd: () => set(key, [...d[key], { id: uid(), text: '' }]),
  })

  const sub = d.rows.reduce((s, r) => s + amount(r), 0)
  const taxable = Math.max(sub - num(d.discount), 0)
  const calc = { sub, taxable, total: taxable * 1.18 }
  const pages = buildPages(d.rows)
  const lastRows = pages.reduce((a, c, k) => (c.summaryOnly ? a : k), 0)

  const newQuote = () => {
    if (!confirm('Start a new quotation? Current details will be cleared.')) return
    localStorage.setItem('ba_qno', Number(localStorage.getItem('ba_qno') || 1) + 1)
    setD(blank())
  }

  const download = async () => {
    setBusy(true)
    try {
      await document.fonts.ready
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
      const sheets = document.querySelectorAll('.sheet')
      for (let i = 0; i < sheets.length; i++) {
        const canvas = await html2canvas(sheets[i], {
          scale: 2, useCORS: true, windowWidth: 1000,
          onclone: (doc) => {
            doc.body.classList.add('exporting')
            // Replace form fields with plain text so the PDF draws them correctly
            const sel = '.sheet input:not([type=file]), .sheet textarea, .sheet select'
            const originals = document.querySelectorAll(sel)
            doc.querySelectorAll(sel).forEach((el, k) => {
              const o = originals[k]
              const cs = window.getComputedStyle(o)
              const box = doc.createElement('div')
              box.textContent = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value
              box.className = el.className
              const multi = el.tagName === 'TEXTAREA'
              Object.assign(box.style, {
                display: multi ? 'block' : 'inline-block',
                width: o.offsetWidth + 'px',
                minHeight: o.offsetHeight + 'px',
                font: cs.font, color: cs.color, textAlign: cs.textAlign,
                lineHeight: '1.45', whiteSpace: multi ? 'pre-wrap' : 'nowrap',
                overflow: 'visible', background: 'transparent',
              })
              el.replaceWith(box)
            })
            doc.querySelectorAll('.sheet').forEach((s) => (s.style.transform = 'none'))
            doc.querySelectorAll('.page-wrap').forEach((w) => { w.style.width = PAGE_W + 'px'; w.style.height = PAGE_H + 'px' })
          },
        })
        if (i > 0) pdf.addPage()
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297)
      }
      pdf.save(`Quotation-${d.quoteNo}.pdf`)
    } finally { setBusy(false) }
  }

  return (
    <>
      <div className="toolbar">
        <label><input type="checkbox" checked={d.showHsn} onChange={(e) => set('showHsn', e.target.checked)} /> HSN column</label>
        <label><input type="checkbox" checked={d.igst} onChange={(e) => set('igst', e.target.checked)} /> IGST 18%</label>
        <button onClick={addRow}>+ Add row</button>
        <button onClick={newQuote}>New quote</button>
        <button className="primary" onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download PDF'}</button>
      </div>

      {pages.map((chunk, i) => (
        <Sheet key={i} scale={scale}>
          <Header d={d} set={set} first={i === 0} />
          {!chunk.summaryOnly && (
            <Table d={d} chunk={chunk} setRow={setRow} delRow={delRow} addRow={addRow} isLast={i === lastRows} />
          )}
          {chunk.summary && <Summary d={d} set={set} calc={calc} />}
        </Sheet>
      ))}

      <Sheet scale={scale}>
        <Header d={d} set={set} first={false} />
        <h2 className="mh">MATERIALS LIST:</h2>
        <div className="mhead"><span>S.NO</span><span>MATERIALS</span></div>
        <ListEditor items={d.materials} numbered addLabel="+ Add material" {...listOps('materials')} />
        <div className="thanks"><AutoText value={d.thanks} onChange={(v) => set('thanks', v)} /></div>
        <div className="regards">Regards<input value={d.regards} onChange={(e) => set('regards', e.target.value)} /></div>
        <h4 className="tt">Terms &amp; Conditions</h4>
        <ListEditor items={d.terms} addLabel="+ Add term" {...listOps('terms')} />
      </Sheet>
    </>
  )
}
