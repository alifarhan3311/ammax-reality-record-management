import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Activity, AlertCircle, ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, Building2, CalendarDays, Check, CheckCircle2, ChevronDown, Download, Eye, EyeOff, FilePlus2, FileText, LogOut, Moon, Pencil, Plus, Printer, Receipt, RotateCcw, Search, ShieldCheck, Sun, Trash2, UserRound, Users, X } from 'lucide-react';

const splitSellerName = sellerName => {
  const trimmed = String(sellerName || '').trim();
  if (!trimmed) return { firstName: '', lastName: '' };
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' };
  }
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts.at(-1) || ''
  };
};

const emptyForm = {
  address: '', agent: '', buyerAgent: '', sellerAgent: '', closeOfDeal: '', salePrice: '', buyer: '',
  acceptanceDate: '', dealNumber: '', email: '', seller: '', sellerFirstName: '', sellerLastName: '', reviewer: '',
  type: 'Purchase', dealRepresentation: '', checklistType: 'Buyer Side Sale', office: '', subjectRemovalDate: '', assignedAgent: ''
};
const cleanNumberInput = value => String(value ?? '').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
const formatNumberInput = value => {
  const clean = cleanNumberInput(value);
  if (!clean) return '';
  const [integer, decimals] = clean.split('.');
  const grouped = (integer || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
};

function useThemePreference() {
  const [dark, setDark] = useState(() => localStorage.getItem('ammax-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('ammax-theme', dark ? 'dark' : 'light');
  }, [dark]);
  return [dark, () => setDark(current => !current)];
}

const sortTransactions = (items, sortField, sortOrder) => {
  if (!sortField) return items;
  const sorted = [...items].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    if (sortField === 'salePrice') {
      const numA = Number(valA) || 0;
      const numB = Number(valB) || 0;
      return numA - numB;
    }
    if (sortField === 'dealNumber') {
      const strA = String(valA ?? '');
      const strB = String(valB ?? '');
      return strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });
    }
    if (['closeOfDeal', 'acceptanceDate', 'createdAt'].includes(sortField)) {
      const timeA = valA ? new Date(valA).getTime() : 0;
      const timeB = valB ? new Date(valB).getTime() : 0;
      return timeA - timeB;
    }
    const strA = String(valA ?? '');
    const strB = String(valB ?? '');
    return strA.localeCompare(strB, undefined, { sensitivity: 'base' });
  });
  return sortOrder === 'desc' ? sorted.reverse() : sorted;
};

const fields = [
  ['address', 'Address', 'textarea', '32 Kirkpatrick St, Kirkland Lake, ON P2N 2H1'],
  ['buyerAgent', 'Buyer Agent', 'text', 'Syed Naqvi'],
  ['sellerAgent', 'Seller Agent', 'text', 'Linda Belanger'],
  ['coBuyerAgent', 'Co Agent', 'select', ['Seller', 'Buyer']],
  ['buyer', 'Buyer', 'text', 'Muhammad Akbar Khan'],
  ['seller', 'Seller', 'text', 'Linda Marie Helene Belanger'],
  ['email', 'Email', 'email', 'client@example.com'],
  ['acceptanceDate', 'Acceptance Date', 'date'],
  ['closeOfDeal', 'Close of Deal', 'date'],
  ['subjectRemovalDate', 'Condition Removal Date', 'date'],
  ['dealNumber', 'Deal Number', 'text', '0'],
  ['salePrice', 'Sale Price', 'number', '133000'],
  ['office', 'Office', 'text', 'Brampton'],
  ['type', 'Deal Type', 'select', ['Purchase', 'Sale', 'Lease']],
  ['dealRepresentation', 'Deal (Representation)', 'select', ['Selling Side', 'Listing Side', 'Both Side']],
  ['checklistType', 'Checklist Type', 'select', ['Buyer Side Sale', 'Seller Side Sale', 'Rental']]
];

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return response.json();
  const text = await response.text();
  if (text.startsWith('An error occurred') || text.includes('FUNCTION_INVOCATION')) throw new Error('Server temporarily unavailable. Check Vercel Function logs and environment variables.');
  throw new Error(text?.slice(0, 180) || `Server returned HTTP ${response.status}`);
}

function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return <div className="password-input-wrap"><input {...props} type={visible ? 'text' : 'password'} /><button type="button" className="password-toggle" onClick={() => setVisible(current => !current)} aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>;
}

function Header({ dark, toggleTheme, user, onLogout }) {
  return <header className="header">
    <div className="nav-shell">
      <Link className="brand" to="/" aria-label="AMMAX Realty home">
        <img className="logo-image" src="https://ammax.ca/logo.png" alt="AMMAX" />
        <span>AMMAX REALTY INC<span className="gold">.</span></span>
      </Link>
      <div className="header-actions">{user?.role === 'admin' && <nav className="admin-nav" aria-label="Admin"><Link to="/admin/users" title="Agents" aria-label="Agents"><Users size={14}/><span>Agents</span></Link><Link to="/admin/logs" title="Logs" aria-label="Logs"><Activity size={14}/><span>Logs</span></Link></nav>}{user && <div className="user-chip"><span className="user-avatar">{user.role === 'admin' ? <ShieldCheck size={16} /> : <UserRound size={16} />}</span><span><strong>{user.name}</strong><small>{user.role}</small></span></div>}
        <button className="theme-button" onClick={toggleTheme} aria-label="Toggle theme">{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
        {user && <button className="logout-button" onClick={onLogout}><LogOut size={15} /> Logout</button>}
      </div>
    </div>
  </header>;
}

const getDealStatus = item => {
  const s = String(item?.status || '').trim().toLowerCase();
  if (s === 'close deal' || s === 'closed' || s === 'close') return 'Close Deal';
  return 'Open Deal';
};

function TransactionCard({ item, onDelete, showOwner, sortField, sortOrder, onSort }) {
  const dealStatus = getDealStatus(item);
  const display = [
    ['Address', item.address, 'address'],
    ['Buyer', item.buyer, 'buyer'],
    ['Buyer Agent', item.buyerAgent || item.agent, 'agent'],
    ['Close of Deal', item.closeOfDeal, 'closeOfDeal'],
    ['Sale Price', item.salePrice ? `$${Number(item.salePrice).toLocaleString('en-CA', { minimumFractionDigits: 2 })}` : '—', 'salePrice'],
    ['Type', item.type, 'type'],
    ['Deal Number', item.dealNumber, 'dealNumber']
  ];
  return <article className="transaction-card">
    <div className="card-details">{display.map(([label, value, fieldKey]) => {
      const isActive = sortField === fieldKey;
      return <div className="detail" key={label}>
        <button
          type="button"
          className={`detail-sort-btn ${isActive ? 'is-active' : ''}`}
          onClick={() => onSort?.(fieldKey)}
          title={`Sort by ${label}`}
        >
          <span>{label}</span>
          <span className="sort-indicator">
            {isActive ? (sortOrder === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={10} className="dim" />}
          </span>
        </button>
        <strong>{value || '—'}</strong>
      </div>;
    })}</div>
    {showOwner && <div className="owner-line"><ShieldCheck size={13} /><span>Created by <strong>{item.createdBy?.name || 'Administrator'}</strong>{item.createdBy?.email && ` · ${item.createdBy.email}`}</span></div>}
    <div className="card-actions">
      <span className={`deal-status-badge status-${dealStatus === 'Close Deal' ? 'closed' : 'open'}`}>
        <span className="status-dot" />
        {dealStatus}
      </span>
      <Link className="action-button view-action" to={`/transactions/${item._id || item.id}`} aria-label={`View ${item.address}`} title="View transaction"><Eye size={18} /></Link>
      <Link className="action-button edit-action" to={`/transactions/${item._id || item.id}?edit=1`} aria-label={`Edit ${item.address}`} title="Edit transaction"><Pencil size={17} /></Link>
      {showOwner && <button className="action-button delete-action" type="button" onClick={() => onDelete(item)} aria-label={`Delete ${item.address}`} title="Delete transaction"><Trash2 size={17} /></button>}
    </div>
  </article>;
}

const summaryFields = [
  ['Acceptance Date', 'acceptanceDate'], ['Close of Deal', 'closeOfDeal'], ['Condition Removal Date', 'subjectRemovalDate'],
  ['Assign Agent', 'assignedAgent'], ['Address', 'address'],
  ['Buyer Agent', 'buyerAgent'], ['Seller Agent', 'sellerAgent'], ['Co Agent', 'coBuyerAgent'],
  ['Buyer', 'buyer'], ['Seller', 'seller'], ['Email', 'email'],
  ['Deal Number', 'dealNumber'], ['Sale Price', 'salePrice'], ['Office', 'office'],
  ['Deal Type', 'type'], ['Deal (Representation)', 'dealRepresentation'], ['Checklist Type', 'checklistType']
];

function CoAgentMultiSelect({ value = '', onChange, agents = [], disabled = false }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selected = Array.isArray(value)
    ? value.map(v => String(v?.name || v || '').trim()).filter(Boolean)
    : String(value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

  const optionList = agents.map(a => (typeof a === 'object' ? a.name : a) || '').filter(Boolean);
  const uniqueOptions = Array.from(new Set(optionList.map(o => String(o).trim()).filter(Boolean)));

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const isOptionChecked = (opt) => {
    const target = String(opt || '').trim().toLowerCase();
    return selected.some(s => s.toLowerCase() === target);
  };

  const toggleOption = (opt) => {
    if (disabled) return;
    const cleanOpt = String(opt || '').trim();
    if (!cleanOpt) return;
    const target = cleanOpt.toLowerCase();
    const exists = selected.some(s => s.toLowerCase() === target);
    const next = exists
      ? selected.filter(s => s.toLowerCase() !== target)
      : [...selected, cleanOpt];
    onChange(next.join(', '));
  };

  const removeChip = (e, opt) => {
    e.stopPropagation();
    if (disabled) return;
    const target = String(opt || '').trim().toLowerCase();
    const next = selected.filter(s => s.toLowerCase() !== target);
    onChange(next.join(', '));
  };

  return (
    <div
      ref={containerRef}
      className={`coagent-multiselect ${disabled ? 'is-disabled' : ''} ${open ? 'is-open' : ''}`}
    >
      <div
        className="coagent-multiselect-trigger"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!disabled) setOpen(!open);
        }}
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen(!open);
          }
        }}
      >
        <div className="coagent-chips-wrap">
          {selected.length === 0 ? (
            <span className="coagent-placeholder">{disabled ? 'None' : 'Select Co Agent(s)...'}</span>
          ) : (
            selected.map(item => (
              <span key={item} className="coagent-chip">
                <span className="coagent-chip-text">{item}</span>
                {!disabled && (
                  <button
                    type="button"
                    className="coagent-chip-remove"
                    onClick={(e) => removeChip(e, item)}
                    title={`Remove ${item}`}
                    aria-label={`Remove ${item}`}
                  >
                    <X size={11} strokeWidth={2.5} />
                  </button>
                )}
              </span>
            ))
          )}
        </div>
        {!disabled && (
          <span className="coagent-arrow">
            <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }} />
          </span>
        )}
      </div>

      {open && !disabled && (
        <div className="coagent-dropdown-menu" role="listbox">
          {uniqueOptions.map(opt => {
            const isChecked = isOptionChecked(opt);
            return (
              <div
                key={opt}
                className={`coagent-option-item ${isChecked ? 'is-selected' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleOption(opt);
                }}
                role="option"
                aria-selected={isChecked}
              >
                <div className={`coagent-custom-checkbox ${isChecked ? 'is-checked' : ''}`}>
                  {isChecked && <Check size={12} strokeWidth={3.5} color="#111" />}
                </div>
                <span className="coagent-option-label">{opt}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const provinceMap = {
  ON: 'Ontario',
  AB: 'Alberta',
  BC: 'British Columbia',
  MB: 'Manitoba',
  NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia',
  PE: 'Prince Edward Island',
  QC: 'Quebec',
  SK: 'Saskatchewan'
};
const normalizeProvince = prov => {
  const p = String(prov || '').trim();
  return provinceMap[p.toUpperCase()] || p;
};

const toDateInputValue = val => {
  if (!val) return '';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    try {
      return d.toISOString().slice(0, 10);
    } catch {
      return '';
    }
  }
  return '';
};

function TransactionEditForm({ transaction, onUpdated, readOnly = false, onEditMode }) {
  const addressParts = transaction.address?.split(',').map(part => part.trim()) || [];
  const streetMatch = (addressParts[0] || '').match(/^(\d+[A-Za-z-]*)\s+(.*)$/);
  const provincePostal = (addressParts[2] || '').match(/^(.+?)\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i);
  const [form, setForm] = useState({
    address: transaction.address || '',
    agent: transaction.buyerAgent || transaction.agent || '',
    buyerAgent: transaction.buyerAgent || transaction.agent || '',
    sellerAgent: transaction.sellerAgent || '',
    office: transaction.office || '',
    buyer: transaction.buyer || '',
    email: transaction.email || '',
    seller: transaction.seller || '',
    mlsNumber: transaction.mlsNumber || '',
    checklistType: transaction.checklistType || 'Buyer Side Sale',
    streetNumber: transaction.streetNumber || streetMatch?.[1] || '',
    direction: transaction.direction || '',
    streetName: transaction.streetName || streetMatch?.[2] || '',
    unitNumber: transaction.unitNumber || '',
    postalCode: transaction.postalCode || provincePostal?.[2] || '',
    province: normalizeProvince(transaction.province || provincePostal?.[1] || ''),
    city: transaction.city || addressParts[1] || '',
    county: transaction.county || '',
    coBuyerAgent: transaction.coBuyerAgent || (transaction.reviewer && transaction.reviewer !== 'Unassigned' ? transaction.reviewer : '') || '',
    type: transaction.type || 'Purchase',
    dealRepresentation: transaction.dealRepresentation || '',
    salePrice: transaction.salePrice || '',
    dealNumber: transaction.dealNumber || '',
    officeLead: transaction.officeLead || '',
    subjectRemovalDate: toDateInputValue(transaction.subjectRemovalDate),
    acceptanceDate: toDateInputValue(transaction.acceptanceDate),
    closeOfDeal: toDateInputValue(transaction.closeOfDeal),
    actualClosingDate: toDateInputValue(transaction.actualClosingDate)
  });

  useEffect(() => {
    const parts = transaction.address?.split(',').map(part => part.trim()) || [];
    const street = (parts[0] || '').match(/^(\d+[A-Za-z-]*)\s+(.*)$/);
    const prov = (parts[2] || '').match(/^(.+?)\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i);
    setForm({
      address: transaction.address || '',
      agent: transaction.buyerAgent || transaction.agent || '',
      buyerAgent: transaction.buyerAgent || transaction.agent || '',
      sellerAgent: transaction.sellerAgent || '',
      office: transaction.office || '',
      buyer: transaction.buyer || '',
      email: transaction.email || '',
      seller: transaction.seller || '',
      mlsNumber: transaction.mlsNumber || '',
      checklistType: transaction.checklistType || 'Buyer Side Sale',
      streetNumber: transaction.streetNumber || street?.[1] || '',
      direction: transaction.direction || '',
      streetName: transaction.streetName || street?.[2] || '',
      unitNumber: transaction.unitNumber || '',
      postalCode: transaction.postalCode || prov?.[2] || '',
      province: normalizeProvince(transaction.province || prov?.[1] || ''),
      city: transaction.city || parts[1] || '',
      county: transaction.county || '',
      coBuyerAgent: transaction.coBuyerAgent || (transaction.reviewer && transaction.reviewer !== 'Unassigned' ? transaction.reviewer : '') || '',
      type: transaction.type || 'Purchase',
      dealRepresentation: transaction.dealRepresentation || '',
      salePrice: transaction.salePrice || '',
      dealNumber: transaction.dealNumber || '',
      officeLead: transaction.officeLead || '',
      subjectRemovalDate: toDateInputValue(transaction.subjectRemovalDate),
      acceptanceDate: toDateInputValue(transaction.acceptanceDate),
      closeOfDeal: toDateInputValue(transaction.closeOfDeal),
      actualClosingDate: toDateInputValue(transaction.actualClosingDate)
    });
  }, [transaction]);

  const [agents, setAgents] = useState([]);
  useEffect(() => {
    fetch('/api/agents')
      .then(readApiResponse)
      .then(items => setAgents(items))
      .catch(() => {});
  }, []);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const update = (name, value) => setForm(current => ({ ...current, [name]: value }));

  const handleAddressChange = val => {
    const updates = { address: val };
    const parts = val.split(',').map(p => p.trim());
    if (parts.length > 0 && parts[0]) {
      const street = parts[0].match(/^(\d+[A-Za-z-]*)\s+(.*)$/);
      if (street) {
        updates.streetNumber = street[1];
        updates.streetName = street[2];
      } else {
        updates.streetName = parts[0];
      }
    }
    if (parts.length > 1 && parts[1]) {
      updates.city = parts[1];
    }
    if (parts.length > 2 && parts[2]) {
      const provPostal = parts[2].match(/^(.+?)\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i);
      if (provPostal) {
        updates.province = normalizeProvince(provPostal[1]);
        updates.postalCode = provPostal[2];
      }
    }
    setForm(current => ({ ...current, ...updates }));
  };

  const updateAddressPart = (name, val) => {
    setForm(current => {
      const next = { ...current, [name]: val };
      const street = [next.streetNumber, next.direction, next.streetName].filter(Boolean).join(' ');
      const cityLine = [next.province, next.postalCode].filter(Boolean).join(' ');
      next.address = [street, next.city, cityLine].filter(Boolean).join(', ') || next.address;
      return next;
    });
  };

  const save = async event => {
    event.preventDefault();
    if (readOnly) return;
    setSaving(true);
    setMessage('');
    const { firstName, lastName } = splitSellerName(form.seller);
    const street = [form.streetNumber, form.direction, form.streetName].filter(Boolean).join(' ');
    const cityLine = [form.province, form.postalCode].filter(Boolean).join(' ');
    const computedAddress = (form.address && form.address.trim()) || [street, form.city, cityLine].filter(Boolean).join(', ') || transaction.address || '';
    const payload = {
      ...form,
      agent: form.buyerAgent || form.agent || '',
      buyerAgent: form.buyerAgent || form.agent || '',
      sellerAgent: form.sellerAgent || '',
      address: computedAddress,
      office: (form.office || '').trim(),
      sellerFirstName: firstName,
      sellerLastName: lastName,
      contacts: {
        ...(transaction.contacts || {}),
        seller_landlord: [{
          ...blankContact,
          ...((transaction.contacts?.seller_landlord?.[0]) || {}),
          firstName: firstName || transaction.sellerFirstName || '',
          lastName: lastName || transaction.sellerLastName || '',
          email: form.email || transaction.email || ''
        }]
      }
    };
    try {
      const response = await fetch(`/api/transactions/${transaction._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not update transaction');
      onUpdated(result);
      setMessage('Transaction saved successfully.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const input = (label, name, type = 'text', required = false, isReadOnly = false, customOnChange = null) => (
    <label>
      <span>{label}{required && !readOnly && <b> *</b>}</span>
      <input
        type={type}
        step={type === 'number' ? '0.01' : undefined}
        value={form[name] ?? ''}
        onChange={customOnChange || (e => update(name, e.target.value))}
        required={required && !readOnly}
        readOnly={readOnly || isReadOnly}
        disabled={readOnly}
      />
    </label>
  );

  return (
    <form className="transaction-edit-form" onSubmit={save}>
      <div className="section-heading">
        <span className="eyebrow">{readOnly ? 'View Mode' : 'Property & Deal'}</span>
        <h2>Transaction Information</h2>
      </div>
      <div className="transaction-form-grid">
        {input('Buyer Agent', 'buyerAgent', 'text', true, false, e => {
          update('buyerAgent', e.target.value);
          update('agent', e.target.value);
        })}
        {input('Seller Agent', 'sellerAgent', 'text', false)}
        <label>
          <span>Office <b>*</b></span>
          <select
            value={form.office}
            onChange={e => update('office', e.target.value)}
            required={!readOnly}
            disabled={readOnly}
          >
            <option value="">Select office</option>
            <option value="3001 Markham Rd Unit 20, Scarborough, ON M1X 1L6">3001 Markham Rd Unit 20, Scarborough, ON M1X 1L6</option>
            <option value="Brampton">Brampton</option>
            <option value="Toronto">Toronto</option>
            <option value="Mississauga">Mississauga</option>
            <option value="Vaughan">Vaughan</option>
            <option value="Other">Other</option>
            {form.office && !['3001 Markham Rd Unit 20, Scarborough, ON M1X 1L6', 'Brampton', 'Toronto', 'Mississauga', 'Vaughan', 'Other'].includes(form.office) && (
              <option value={form.office}>{form.office}</option>
            )}
          </select>
        </label>
        {input('Buyer', 'buyer', 'text', true)}
        {input('Email', 'email', 'email', true)}
        {input('Seller', 'seller', 'text')}
        {input('MLS#', 'mlsNumber')}
        {input('Address', 'address', 'text', true, false, e => handleAddressChange(e.target.value))}
        <label>
          <span>Checklist Type <b>*</b></span>
          <select disabled={readOnly} value={form.checklistType} onChange={e => update('checklistType', e.target.value)} required={!readOnly}>
            <option>Buyer Side Sale</option><option>Seller Side Sale</option><option>Rental</option>
          </select>
        </label>
        <div className="address-pair">
          {input('Street No.', 'streetNumber', 'text', false, false, e => updateAddressPart('streetNumber', e.target.value))}
          <label>
            <span>Direction</span>
            <select disabled={readOnly} value={form.direction} onChange={e => updateAddressPart('direction', e.target.value)}>
              <option value="">Select</option>
              <option>N</option><option>S</option><option>E</option><option>W</option>
              <option>NE</option><option>NW</option><option>SE</option><option>SW</option>
            </select>
          </label>
        </div>
        {input('Street Name', 'streetName', 'text', false, false, e => updateAddressPart('streetName', e.target.value))}
        <div className="address-pair">
          {input('Unit #', 'unitNumber', 'text', false, false, e => updateAddressPart('unitNumber', e.target.value))}
          {input('Postal Code', 'postalCode', 'text', false, false, e => updateAddressPart('postalCode', e.target.value))}
        </div>
        <label>
          <span>Province <b>*</b></span>
          <select disabled={readOnly} value={form.province} onChange={e => updateAddressPart('province', e.target.value)}>
            <option value="">Select province</option>
            <option>Ontario</option><option>Alberta</option><option>British Columbia</option>
            <option>Manitoba</option><option>New Brunswick</option><option>Newfoundland and Labrador</option>
            <option>Nova Scotia</option><option>Prince Edward Island</option><option>Quebec</option>
            <option>Saskatchewan</option>
          </select>
        </label>
        {input('City', 'city', 'text', false, false, e => updateAddressPart('city', e.target.value))}
        {input('County', 'county', 'text', false, false, e => updateAddressPart('county', e.target.value))}
        <div className="coagent-form-field">
          <span className="field-label">Co Agent</span>
          <CoAgentMultiSelect
            value={form.coBuyerAgent}
            onChange={val => update('coBuyerAgent', val)}
            agents={agents}
            disabled={readOnly}
          />
        </div>
        <label>
          <span>Deal Type <b>*</b></span>
          <select disabled={readOnly} value={form.type} onChange={e => update('type', e.target.value)} required={!readOnly}>
            <option>Purchase</option><option>Sale</option><option>Lease</option>
          </select>
        </label>
        <label>
          <span>Deal (Representation) <b>*</b></span>
          <select disabled={readOnly} value={form.dealRepresentation} onChange={e => update('dealRepresentation', e.target.value)} required={!readOnly}>
            <option value="">Select deal type</option><option>Selling Side</option><option>Listing Side</option><option>Both Side</option>
          </select>
        </label>
        <label>
          <span>Sale Price <b>*</b></span>
          <input
            inputMode="decimal"
            value={formatNumberInput(form.salePrice)}
            onChange={e => update('salePrice', cleanNumberInput(e.target.value))}
            required={!readOnly}
            readOnly={readOnly}
            disabled={readOnly}
          />
        </label>
        {input('Deal Number', 'dealNumber', 'text', false, false)}
        <label>
          <span>Office Lead</span>
          <select disabled={readOnly} value={form.officeLead} onChange={e => update('officeLead', e.target.value)}>
            <option value="">Select</option><option>Yes</option><option>No</option>
          </select>
        </label>
        {input('Condition Removal Date', 'subjectRemovalDate', 'date')}
        {input('Acceptance Date', 'acceptanceDate', 'date')}
        {input('Close of Deal', 'closeOfDeal', 'date')}
        {input('Actual Closing Date', 'actualClosingDate', 'date')}
      </div>
      {readOnly ? (
        <div className="contact-actions">
          <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Click "Switch to Edit Mode" to make changes.</p>
          {onEditMode && (
            <button className="primary" type="button" onClick={onEditMode}>
              <Pencil size={14} style={{ marginRight: '6px' }} /> Enable Edit Mode
            </button>
          )}
        </div>
      ) : (
        <div className="contact-actions">
          {message && <p className={message.includes('successfully') ? 'success' : 'error'}>{message}</p>}
          <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Transaction'}</button>
        </div>
      )}
    </form>
  );
}

const contactCategories = ['Seller / Landlord', 'Buyer / Tenant', 'Lawyer Information', 'Agent Representing Other Side', 'Transaction Coordinator'];
const blankContact = { entity: false, firstName: '', lastName: '', companyName: '', email: '', streetNumber: '', streetName: '', postalCode: '', city: '', province: '', fax: '', phone: '', alternatePhone: '', notes: '', forwardingAddress: '' };
const contactKey = category => category.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

function LegacyContactsForm({ transaction, onUpdated }) {
  const [category, setCategory] = useState(contactCategories[0]);
  const [contacts, setContacts] = useState(transaction.contacts || {});
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const key = contactKey(category);
  const parsedSeller = splitSellerName(transaction.seller);
  const initialSeller = key === 'seller_landlord' ? {
    firstName: transaction.sellerFirstName || parsedSeller.firstName,
    lastName: transaction.sellerLastName || parsedSeller.lastName,
    email: transaction.email || ''
  } : {};
  const data = { ...blankContact, ...initialSeller, ...(contacts[key] || {}) };
  useEffect(() => {
    if (search.trim().length < 2) { setSearchResults([]); setSearching(false); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/contacts/search?q=${encodeURIComponent(search.trim())}`, { signal: controller.signal });
        const result = await readApiResponse(response);
        if (!response.ok) throw new Error(result.message || 'Contact search failed');
        setSearchResults(result);
      } catch (error) { if (error.name !== 'AbortError') setMessage(error.message); }
      finally { setSearching(false); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);
  const selectContact = result => {
    setContacts(current => ({ ...current, [key]: { ...blankContact, ...result.contact } }));
    setSearch(''); setSearchResults([]); setMessage(`Contact loaded from ${result.transactionAddress}.`);
  };
  const update = (name, value) => setContacts(current => ({ ...current, [key]: { ...data, [name]: value } }));
  const copyAddress = () => {
    const addressParts = transaction.address?.split(',').map(part => part.trim()) || [];
    const streetMatch = (addressParts[0] || '').match(/^(\d+[A-Za-z-]*)\s+(.*)$/);
    update('streetNumber', streetMatch?.[1] || '');
    setContacts(current => ({ ...current, [key]: { ...data, streetNumber: streetMatch?.[1] || '', streetName: streetMatch?.[2] || addressParts[0] || '', city: addressParts[1] || '', province: addressParts[2] || '' } }));
  };
  const save = async event => {
    event.preventDefault(); setSaving(true); setMessage('');
    const finalContacts = { ...contacts, [key]: data };
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/contacts`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contacts: finalContacts }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save contact');
      setContacts(result.contacts || finalContacts); onUpdated(result); setMessage('Contact saved successfully.');
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  };
  const labelPrefix = category === 'Seller / Landlord' ? 'Seller' : category === 'Buyer / Tenant' ? 'Buyer' : 'Contact';
  return <div className="contacts-layout">
    <aside className="contact-sidebar">{contactCategories.map(item => <button className={category === item ? 'active' : ''} onClick={() => { setCategory(item); setMessage(''); }} key={item}>{item}</button>)}</aside>
    <form className="contact-form" onSubmit={save}>
      <div className="contact-form-heading"><div><span className="eyebrow">{category}</span><h2>Contact information</h2></div>{contacts[key] && <span className="saved-badge">Saved</span>}</div>
      <div className="contact-search"><span>Search Contacts</span><div className="search"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name, email, phone or company" />{searching && <small>Searching…</small>}</div>{searchResults.length > 0 && <div className="contact-search-results">{searchResults.map(result => <button type="button" key={result.id} onClick={() => selectContact(result)}><strong>{[result.contact.firstName, result.contact.lastName].filter(Boolean).join(' ') || result.contact.companyName || 'Unnamed contact'}</strong><span>{result.contact.email || result.contact.phone || result.transactionAddress}</span><small>{result.category.replaceAll('_', ' ')} · {result.transactionAddress}</small></button>)}</div>}{search.trim().length >= 2 && !searching && searchResults.length === 0 && <div className="contact-search-empty">No matching saved contact</div>}</div>
      <div className="or-divider"><span>Or Enter New Contact</span></div>
      <label className="check-field"><input type="checkbox" checked={data.entity} onChange={event => update('entity', event.target.checked)} /><span>{labelPrefix} is a trust, company, or other entity</span></label>
      <div className="contact-fields">
        <label><span>{labelPrefix}'s First Name <b>*</b></span><input value={data.firstName} onChange={e => update('firstName', e.target.value)} required={!data.entity} /></label>
        <label><span>{labelPrefix}'s Last Name <b>*</b></span><input value={data.lastName} onChange={e => update('lastName', e.target.value)} required={!data.entity} /></label>
        <label><span>Company Name</span><input value={data.companyName} onChange={e => update('companyName', e.target.value)} /></label>
        <label><span>E-mail</span><input type="email" value={data.email} onChange={e => update('email', e.target.value)} /></label>
      </div>
      <button className="copy-address" type="button" onClick={copyAddress}>Copy property address to {labelPrefix.toLowerCase()}'s address</button>
      <div className="contact-fields">
        <label><span>Street Number</span><input value={data.streetNumber} onChange={e => update('streetNumber', e.target.value)} /></label>
        <label><span>Street Name</span><input value={data.streetName} onChange={e => update('streetName', e.target.value)} /></label>
        <label><span>Postal Code</span><input value={data.postalCode} onChange={e => update('postalCode', e.target.value)} /></label>
        <label><span>City</span><input value={data.city} onChange={e => update('city', e.target.value)} /></label>
        <label><span>Province</span><input value={data.province} onChange={e => update('province', e.target.value)} /></label>
        <label><span>Fax</span><input value={data.fax} onChange={e => update('fax', e.target.value)} /></label>
        <label><span>Phone</span><input value={data.phone} onChange={e => update('phone', e.target.value)} /></label>
        <label><span>Alternate Phone</span><input value={data.alternatePhone} onChange={e => update('alternatePhone', e.target.value)} /></label>
        <label className="contact-wide"><span>Notes</span><textarea value={data.notes} onChange={e => update('notes', e.target.value)} /></label>
        <label className="contact-wide"><span>Forwarding Address</span><textarea value={data.forwardingAddress} onChange={e => update('forwardingAddress', e.target.value)} /></label>
      </div>
      <div className="contact-actions">{message && <p className={message.includes('successfully') ? 'success' : 'error'}>{message}</p>}<button className="primary" disabled={saving}>{saving ? 'Saving…' : `Save ${category}`}</button></div>
    </form>
  </div>;
}

function ContactsForm({ transaction, onUpdated, readOnly = false }) {
  const [category, setCategory] = useState(contactCategories[0]);
  const [contacts, setContacts] = useState(transaction.contacts || {});
  const [searches, setSearches] = useState({});
  const [results, setResults] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const key = contactKey(category);
  const parsedSeller = splitSellerName(transaction.seller);
  const initialSeller = key === 'seller_landlord' ? {
    firstName: transaction.sellerFirstName || parsedSeller.firstName,
    lastName: transaction.sellerLastName || parsedSeller.lastName,
    email: transaction.email || ''
  } : {};
  const stored = contacts[key];
  let rawEntries = (Array.isArray(stored) ? stored : stored ? [stored] : []).map(contact => ({ ...blankContact, ...contact }));
  const isPartyCategory = key === 'seller_landlord' || key === 'buyer_tenant';
  const partyNames = key === 'seller_landlord'
    ? (Array.isArray(transaction.sellerNames) && transaction.sellerNames.length ? transaction.sellerNames : String(transaction.seller || '').split(',').map(name => name.trim()).filter(Boolean))
    : key === 'buyer_tenant'
      ? (Array.isArray(transaction.buyerNames) && transaction.buyerNames.length ? transaction.buyerNames : String(transaction.buyer || '').split(',').map(name => name.trim()).filter(Boolean))
      : [];
  if (isPartyCategory) {
    const count = Math.max(1, partyNames.length || rawEntries.length);
    rawEntries = Array.from({ length: count }, (_, index) => {
      const parsedName = splitSellerName(partyNames[index] || '');
      const existing = rawEntries[index] || {};
      return { ...blankContact, ...existing,
        firstName: existing.firstName || parsedName.firstName,
        lastName: existing.lastName || parsedName.lastName,
        email: existing.email || (index === 0 && key === 'seller_landlord' ? transaction.email || '' : '')
      };
    });
  }
  if (rawEntries.length === 0) {
    rawEntries = [{ ...blankContact, ...initialSeller }];
  } else if (key === 'seller_landlord' && rawEntries.length > 0) {
    if (!rawEntries[0].firstName && !rawEntries[0].lastName && (initialSeller.firstName || initialSeller.lastName)) {
      rawEntries[0] = { ...rawEntries[0], firstName: initialSeller.firstName, lastName: initialSeller.lastName, email: rawEntries[0].email || initialSeller.email };
    } else if (!rawEntries[0].email && initialSeller.email) {
      rawEntries[0] = { ...rawEntries[0], email: initialSeller.email };
    }
  }
  const entries = rawEntries;
  const setEntries = next => setContacts(current => ({ ...current, [key]: next }));
  const update = (index, name, value) => setEntries(entries.map((contact, position) => position === index ? { ...contact, [name]: value } : contact));
  const addContact = () => setEntries([...entries, { ...blankContact }]);
  const removeContact = index => setEntries(entries.filter((_, position) => position !== index));
  const copyAddress = index => {
    const parts = transaction.address?.split(',').map(part => part.trim()) || [];
    const street = (parts[0] || '').match(/^(\d+[A-Za-z-]*)\s+(.*)$/);
    setEntries(entries.map((contact, position) => position === index ? { ...contact, streetNumber: street?.[1] || '', streetName: street?.[2] || parts[0] || '', city: parts[1] || '', province: parts[2] || '' } : contact));
  };
  const searchContacts = async (index, value) => {
    if (readOnly) return;
    setSearches(current => ({ ...current, [index]: value }));
    if (value.trim().length < 2) return setResults(current => ({ ...current, [index]: [] }));
    try {
      const response = await fetch(`/api/contacts/search?q=${encodeURIComponent(value.trim())}`);
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Contact search failed');
      setResults(current => ({ ...current, [index]: result }));
    } catch (error) { setMessage(error.message); }
  };
  const selectContact = (index, result) => {
    if (readOnly) return;
    setEntries(entries.map((contact, position) => position === index ? { ...blankContact, ...result.contact } : contact));
    setSearches(current => ({ ...current, [index]: '' }));
    setResults(current => ({ ...current, [index]: [] }));
  };
  const save = async event => {
    event.preventDefault();
    if (readOnly) return;
    setSaving(true); setMessage('');
    const finalContacts = { ...contacts, [key]: entries };
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/contacts`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contacts: finalContacts }) });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Could not save contacts');
      setContacts(result.contacts || finalContacts); onUpdated(result); setMessage('Contacts saved successfully.');
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  };
  const prefix = category === 'Seller / Landlord' ? 'Seller' : category === 'Buyer / Tenant' ? 'Buyer' : 'Contact';
  return <div className="contacts-layout">
    <aside className="contact-sidebar">{contactCategories.map(item => <button className={category === item ? 'active' : ''} onClick={() => { setCategory(item); setMessage(''); setSearches({}); setResults({}); }} key={item}>{item}</button>)}</aside>
    <form className="contact-form" onSubmit={save}>
      <div className="contact-form-heading"><div><span className="eyebrow">{readOnly ? `${category} (View Only)` : category}</span><h2>Contact information</h2></div>{contacts[key] && <span className="saved-badge">Saved</span>}</div>
      {entries.map((data, index) => <section className="contact-entry" key={`${key}-${index}`}>
        <div className="contact-entry-heading"><h3>{prefix} {index + 1}</h3>{index > 0 && !readOnly && !isPartyCategory && <button className="remove-contact" type="button" onClick={() => removeContact(index)}><Trash2 size={15} /> Remove</button>}</div>
        {!readOnly && (
          <>
            <div className="contact-search"><span>Search Contacts</span><div className="search"><Search size={17} /><input value={searches[index] || ''} onChange={event => searchContacts(index, event.target.value)} placeholder="Search by name, email, phone or company" /></div>{(results[index] || []).length > 0 && <div className="contact-search-results">{results[index].map(result => <button type="button" key={`${result.id}-${index}`} onClick={() => selectContact(index, result)}><strong>{[result.contact.firstName, result.contact.lastName].filter(Boolean).join(' ') || result.contact.companyName || 'Unnamed contact'}</strong><span>{result.contact.email || result.contact.phone || result.transactionAddress}</span><small>{result.category.replaceAll('_', ' ')} · {result.transactionAddress}</small></button>)}</div>}</div>
            <div className="or-divider"><span>Or Enter New Contact</span></div>
          </>
        )}
        <label className="check-field"><input type="checkbox" checked={data.entity} disabled={readOnly} onChange={event => update(index, 'entity', event.target.checked)} /><span>{prefix} is a trust, company, or other entity</span></label>
        <div className="contact-fields">
          <label><span>{prefix}'s First Name {!readOnly && !data.entity && <b>*</b>}</span><input value={data.firstName} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'firstName', e.target.value)} required={!readOnly && !data.entity} /></label><label><span>{prefix}'s Last Name {!readOnly && !data.entity && <b>*</b>}</span><input value={data.lastName} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'lastName', e.target.value)} required={!readOnly && !data.entity} /></label>
          <label><span>Company Name</span><input value={data.companyName} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'companyName', e.target.value)} /></label><label><span>E-mail</span><input type="email" value={data.email} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'email', e.target.value)} /></label>
        </div>
        {!readOnly && <button className="copy-address" type="button" onClick={() => copyAddress(index)}>Copy property address to {prefix.toLowerCase()}'s address</button>}
        <div className="contact-fields">
          <label><span>Street Number</span><input value={data.streetNumber} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'streetNumber', e.target.value)} /></label><label><span>Street Name</span><input value={data.streetName} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'streetName', e.target.value)} /></label>
          <label><span>Postal Code</span><input value={data.postalCode} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'postalCode', e.target.value)} /></label><label><span>City</span><input value={data.city} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'city', e.target.value)} /></label>
          <label><span>Province</span><input value={data.province} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'province', e.target.value)} /></label><label><span>Fax</span><input value={data.fax} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'fax', e.target.value)} /></label>
          <label><span>Phone</span><input value={data.phone} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'phone', e.target.value)} /></label><label><span>Alternate Phone</span><input value={data.alternatePhone} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'alternatePhone', e.target.value)} /></label>
          <label className="contact-wide"><span>Notes</span><textarea value={data.notes} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'notes', e.target.value)} /></label><label className="contact-wide"><span>Forwarding Address</span><textarea value={data.forwardingAddress} disabled={readOnly} readOnly={readOnly} onChange={e => update(index, 'forwardingAddress', e.target.value)} /></label>
        </div>
      </section>)}
      {!readOnly && !isPartyCategory && <button className="add-contact-button" type="button" onClick={addContact}>+ Add Another {prefix}</button>}
      {readOnly ? (
        <div className="contact-actions">
          <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Contacts cannot be edited.</p>
        </div>
      ) : (
        <div className="contact-actions">{message && <p className={message.includes('successfully') ? 'success' : 'error'}>{message}</p>}<button className="primary" disabled={saving}>{saving ? 'Saving…' : `Save ${category}`}</button></div>
      )}
    </form>
  </div>;
}

const blankCommission = { salePrice: '', personalDeal: 'no', listingCommissionPercent: '', listingCommissionAmount: '', saleCommissionPercent: '', saleCommissionAmount: '', officeGrossCommission: '', adminBrokerageComp: '', otherDeductions: '', holdTrustMoney: 'no', depositAmount: '', chequeDate: '', logBookDate: '', referralType: '', referralAgent: '', referralBrokerageName: '', referralAmount: '', referralPercent: '', supportingDocument: '', instructions: '' };
const money = value => value === '' || value === null || value === undefined ? '' : Number(value).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

function CommissionForm({ transaction, onUpdated, user, readOnly = false }) {
  const [form, setForm] = useState(() => {
    const savedCommission = transaction.commission || {};
    const savedSplits = Array.isArray(savedCommission.splits) ? savedCommission.splits : [];
    const namesOf = value => String(value || '').split(',').map(s => s.trim()).filter(Boolean);
    const partyNames = (list, joined) => Array.isArray(list) && list.length ? list.map(name => String(name || '').trim()).filter(Boolean) : namesOf(joined);
    const coAgents = namesOf(transaction.coBuyerAgent);
    const representation = transaction.dealRepresentation;
    const showBuyerSide = !representation || representation === 'Selling Side' || representation === 'Both Side';
    const showSellerSide = representation === 'Listing Side' || representation === 'Both Side';
    // Selling Side: all buyers + co agent(s)
    // Listing Side: all sellers + co agent(s)
    // Both Side: all buyers + all sellers + co agent(s)
    const agentNames = Array.from(new Set([
      ...(showBuyerSide ? partyNames(transaction.buyerNames, transaction.buyer) : []),
      ...(showSellerSide ? partyNames(transaction.sellerNames, transaction.seller) : []),
      ...coAgents
    ].filter(Boolean)));
    const splits = agentNames.map(name => {
      const saved = savedSplits.find(split => split.name === name);
      return { name, amount: saved?.amount || '', percentage: saved?.percentage || '' };
    });
    const comments = Array.isArray(savedCommission.comments) ? savedCommission.comments : savedCommission.instructions?.trim() ? [{ text: savedCommission.instructions.trim(), createdAt: transaction.updatedAt }] : [];
    return { ...blankCommission, salePrice: transaction.salePrice || '', ...savedCommission, instructions: '', comments, splits };
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const update = (name, value) => {
    if (readOnly) return;
    const next = { ...form, [name]: value };
    const price = Number(name === 'salePrice' ? value : next.salePrice) || 0;
    if (name === 'salePrice' || name === 'listingCommissionPercent') next.listingCommissionAmount = ((price * (Number(next.listingCommissionPercent) || 0)) / 100).toFixed(2);
    if (name === 'salePrice' || name === 'saleCommissionPercent') next.saleCommissionAmount = ((price * (Number(next.saleCommissionPercent) || 0)) / 100).toFixed(2);
    next.officeGrossCommission = ((Number(next.listingCommissionAmount) || 0) + (Number(next.saleCommissionAmount) || 0)).toFixed(2);
    setForm(next);
  };
  const save = async event => {
    event.preventDefault();
    if (readOnly) return;
    setSaving(true); setMessage('');
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/commission`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ commission: form }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save commission');
      setForm({ ...blankCommission, ...(result.commission || form) }); onUpdated(result); setMessage('Commission saved successfully.');
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  };
  const currencyFields = ['salePrice', 'officeGrossCommission', 'adminBrokerageComp', 'otherDeductions', 'depositAmount', 'referralAmount'];
  const updateSplit = (index, name, value) => {
    if (readOnly) return;
    setForm(current => ({ ...current, splits: current.splits.map((split, position) => position === index ? { ...split, [name]: value } : split) }));
  };
  const addCommissionComment = () => {
    if (readOnly) return;
    const text = form.instructions.trim();
    if (!text) return setMessage('Please enter a comment first.');
    setForm(current => ({ ...current, instructions: '', comments: [...(current.comments || []), { text, createdAt: new Date().toISOString() }] }));
    setMessage('Comment added successfully. Save Commission to store it.');
  };
  const field = (label, name, type = 'number', required = false, isReadOnly = false) => {
    const isCurrency = currencyFields.includes(name);
    return <label>
      <span>{label}{required && !readOnly && <b> *</b>}</span>
      <input
        type={isCurrency ? 'text' : type}
        inputMode={isCurrency ? 'decimal' : undefined}
        step={!isCurrency && type === 'number' ? '0.01' : undefined}
        value={isCurrency ? formatNumberInput(form[name]) : form[name]}
        onChange={e => update(name, isCurrency ? cleanNumberInput(e.target.value) : e.target.value)}
        required={required && !readOnly}
        readOnly={readOnly || isReadOnly}
        disabled={readOnly}
      />
    </label>;
  };
  return <form className="commission-form" onSubmit={save}>
    <section className="commission-section"><div className="section-heading"><span className="eyebrow">{readOnly ? 'Financial Details (View Only)' : 'Financial Details'}</span><h2>Commission Info</h2></div>
      <div className="commission-grid">
        {field('Sale Price', 'salePrice', 'number', true)}
        <fieldset className="radio-field"><legend>Personal Deal</legend><label><input type="radio" name="personalDeal" value="yes" checked={form.personalDeal === 'yes'} disabled={readOnly} onChange={e => update('personalDeal', e.target.value)} /> Yes</label><label><input type="radio" name="personalDeal" value="no" checked={form.personalDeal === 'no'} disabled={readOnly} onChange={e => update('personalDeal', e.target.value)} /> No</label></fieldset>
        <div className="split-field"><label><span>Listing Commission % {!readOnly && <b>*</b>}</span><input type="number" step="0.01" value={form.listingCommissionPercent} disabled={readOnly} readOnly={readOnly} onChange={e => update('listingCommissionPercent', e.target.value)} required={!readOnly} /></label><label><span>Calculated Amount</span><input value={money(form.listingCommissionAmount)} readOnly disabled={readOnly} /></label></div>
        {field('Office Gross Commission on Sale', 'officeGrossCommission', 'text', false, true)}
        <div className="split-field"><label><span>Sale Commission % {!readOnly && <b>*</b>}</span><input type="number" step="0.01" value={form.saleCommissionPercent} disabled={readOnly} readOnly={readOnly} onChange={e => update('saleCommissionPercent', e.target.value)} required={!readOnly} /></label><label><span>Calculated Amount</span><input value={money(form.saleCommissionAmount)} readOnly disabled={readOnly} /></label></div>
        {field('Admin Brokerage Comp', 'adminBrokerageComp')}
        {field('Other Deductions', 'otherDeductions')}
      </div>
    </section>
    <section className="commission-section"><div className="section-heading"><h2>Deposits</h2></div>
      <fieldset className="radio-field trust-radio"><legend>Will Your Brokerage Hold Trust Money?</legend><label><input type="radio" name="holdTrustMoney" value="yes" checked={form.holdTrustMoney === 'yes'} disabled={readOnly} onChange={e => update('holdTrustMoney', e.target.value)} /> Yes</label><label><input type="radio" name="holdTrustMoney" value="no" checked={form.holdTrustMoney === 'no'} disabled={readOnly} onChange={e => update('holdTrustMoney', e.target.value)} /> No</label></fieldset>
      <div className="commission-three">{field('Deposit / Receipt Commission Amount', 'depositAmount')}{field('Date of Cheque', 'chequeDate', 'date')}{field('Date Posted to Log Book', 'logBookDate', 'date')}</div>
    </section>
    {user.role === 'admin' && <><section className="commission-section"><div className="section-heading"><h2>Referral Details</h2></div>
      <div className="commission-three"><label><span>Referral Type</span><select value={form.referralType} disabled={readOnly} onChange={e => update('referralType', e.target.value)}><option value="">Select</option><option>Incoming</option><option>Outgoing</option><option>Internal</option></select></label>{field('Referral Agent', 'referralAgent', 'text')}{field('Referral Brokerage Name', 'referralBrokerageName', 'text')}</div>
      <div className="commission-three referral-row">{field('Referral Amount', 'referralAmount')} {field('Referral Percentage', 'referralPercent')}<label><span>Supporting Document (PDF only)</span>{!readOnly && <input className="file-input" type="file" accept="application/pdf" onChange={e => update('supportingDocument', e.target.files[0]?.name || '')} />}{form.supportingDocument && <small>{form.supportingDocument}</small>}</label></div>
    </section>
    <section className="commission-section"><div className="section-heading"><h2>Commission Instructions</h2></div><label className="instruction-field"><span>Additional Commission Breakdown Information</span><textarea value={form.instructions} disabled={readOnly} readOnly={readOnly} onChange={e => update('instructions', e.target.value)} placeholder={readOnly ? 'No additional instructions' : 'Write a comment'} /></label>{!readOnly && <div className="comment-add-row"><button className="secondary add-comment-button" type="button" onClick={addCommissionComment}>+ Add Comment</button></div>}{form.comments?.length > 0 && <div className="commission-comments">{[...form.comments].reverse().map((comment, index) => <article className="commission-comment" key={`${comment.createdAt}-${index}`}><p>{comment.text}</p><time>{new Date(comment.createdAt).toLocaleString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></article>)}</div>}</section>
    <section className="commission-section commission-split-section"><div className="section-heading"><span className="eyebrow">Agent Distribution</span><h2>Commission Split</h2></div>
      <div className="commission-split-head"><span>Agent Name</span><span>Currency Amount</span><span>Percentage</span></div>
      {form.splits.map((split, index) => <div className="commission-split-row" key={`${split.name}-${index}`}>
        <label><span>Agent Name</span><input value={split.name} readOnly disabled={readOnly} /></label>
        <label><span>Currency Amount</span><input inputMode="decimal" value={formatNumberInput(split.amount)} disabled={readOnly} readOnly={readOnly} onChange={e => updateSplit(index, 'amount', cleanNumberInput(e.target.value))} placeholder="0.00" /></label>
        <label><span>Percentage</span><div className="percentage-input"><input type="number" min="0" max="100" step="0.01" value={split.percentage} disabled={readOnly} readOnly={readOnly} onChange={e => updateSplit(index, 'percentage', e.target.value)} placeholder="0" /><b>%</b></div></label>
      </div>)}
    </section></>}
    {readOnly ? (
      <div className="contact-actions">
        <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Commission details cannot be edited.</p>
      </div>
    ) : (
      <div className="contact-actions">{message && <p className={message.includes('successfully') ? 'success' : 'error'}>{message}</p>}<button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Commission'}</button></div>
    )}
  </form>;
}

const checklistDocuments = [
  ['Agreement of Purchase', 'Incomplete'], ['Confirmation of Co-op', 'Incomplete'], ['Buyer Representation', 'Completed'],
  ['Photo Id', 'Required'], ['Copy of Deposit/Receipt', 'Incomplete'], ['Bank Confirmation', 'Required'],
  ['Fintrac (Form 630 and 635)', 'Required'], ['Waivers', 'Incomplete'], ['Amendment', 'If Applicable'],
  ['Other', 'If Applicable'], ['Confirmation of Closing', 'Required'], ['MLS Printout', 'If Applicable'],
  ['Signed Trades (Admin Use Only)', 'Required'], ['Mutual Release', 'If Applicable'], ['Registrant Disclosure', 'If Applicable'],
  ['RECO', 'Required'], ['Listing Agreement', 'Required'], ['MLS Data', 'Required'], ['RECO', 'Required'],
  ['Other', 'If Applicable'], ['Office Document', 'If Applicable'], ['Trade Sheet', 'If Applicable'], ['Other', 'If Applicable']
];
// Rows 21-23 (Office Document, Trade Sheet, Other) are for administrators only; agents never see them.
const adminOnlyChecklistIds = new Set([21, 22, 23]);
// Rows 13 (Signed Trades) and 21 (Office Document) are retired: they stay in saved data so row ids keep matching, but are never shown.
const hiddenChecklistIds = new Set([13, 21]);
const checklistDisplayNumber = id => Number(id) - [...hiddenChecklistIds].filter(hiddenId => hiddenId < Number(id)).length;
const defaultChecklist = () => checklistDocuments.map(([documentation, status], index) => ({ id: index + 1, documentation, status, comments: '', attachment: '' }));
const documentDate = value => value ? new Date(value).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Previous upload';
const checklistWithDefaults = checklist => {
  const savedRows = Array.isArray(checklist) ? checklist : [];
  const savedById = new Map();
  const savedByName = new Map();
  for (const row of savedRows) {
    if (row.id) savedById.set(Number(row.id), row);
    savedByName.set(row.documentation, [...(savedByName.get(row.documentation) || []), row]);
  }
  return defaultChecklist().map(defaultRow => {
    const saved = savedById.get(defaultRow.id) || savedByName.get(defaultRow.documentation)?.shift();
    return { ...defaultRow, ...(saved || {}), id: defaultRow.id, documentation: defaultRow.documentation };
  });
};

function ChecklistForm({ transaction, onUpdated, user, readOnly = false }) {
  const [rows, setRows] = useState(() => checklistWithDefaults(transaction.checklist));
  const [pendingFiles, setPendingFiles] = useState({});
  const [filter, setFilter] = useState('All Statuses');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const update = (id, name, value) => {
    if (readOnly) return;
    setRows(current => current.map(row => row.id === id ? { ...row, [name]: value } : row));
  };
  const removeDocument = async (itemId, fileId, name) => {
    if (readOnly) return;
    if (!window.confirm(`Remove "${name || 'this attachment'}" from the checklist and Google Drive?`)) return;
    setMessage('');
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/checklist/${itemId}/document/${fileId}`, { method: 'DELETE' });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Could not remove attachment');
      setRows(checklistWithDefaults(result.checklist)); onUpdated(result); setMessage('Attachment removed successfully.');
    } catch (error) { setMessage(error.message); }
  };
  const save = async () => {
    if (readOnly) return;
    setSaving(true); setMessage('');
    try {
      let rowsToSave = [...rows];
      for (const [itemId, files] of Object.entries(pendingFiles)) {
        if (!files?.length) continue;
        const uploadedDocuments = [];
        for (const file of files) {
          if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name}: File must be 20 MB or smaller`);

          let uploaded = null;
          // Step 1: Direct Google Drive Resumable Upload (bypasses Vercel 4.5MB limit completely)
          try {
            const sessionRes = await fetch(`/api/transactions/${transaction._id}/checklist/${itemId}/upload-session`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: file.name,
                size: file.size,
                mimeType: file.type || 'application/octet-stream'
              })
            });

            if (sessionRes.ok) {
              const session = await sessionRes.json();
              if (session.uploadUrl) {
                const driveRes = await fetch(session.uploadUrl, {
                  method: 'PUT',
                  headers: {
                    'Content-Type': file.type || 'application/octet-stream'
                  },
                  body: file
                });
                if (driveRes.ok) {
                  uploaded = await driveRes.json();
                }
              }
            }
          } catch (sessionErr) {
            console.warn('Direct upload session initiation failed, falling back to server relay...', sessionErr);
          }

          // Step 2: Fallback to server relay upload if direct upload did not complete
          if (!uploaded || !uploaded.id) {
            const uploadData = new FormData();
            uploadData.append('file', file);
            const uploadResponse = await fetch(`/api/transactions/${transaction._id}/checklist/${itemId}/upload`, { method: 'POST', body: uploadData });
            uploaded = await readApiResponse(uploadResponse);
            if (!uploadResponse.ok) throw new Error(`${file.name}: ${uploaded.error || uploaded.message || 'Upload failed'}`);
          }

          uploadedDocuments.push({
            name: uploaded.name || file.name,
            driveFileId: uploaded.id,
            mimeType: uploaded.mimeType || file.type,
            uploadedAt: uploaded.createdTime || new Date().toISOString()
          });
        }
        rowsToSave = rowsToSave.map(row => {
          if (String(row.id) !== String(itemId)) return row;
          const legacyDocument = row.driveFileId && !(row.documents || []).some(document => document.driveFileId === row.driveFileId) ? [{ name: row.attachment, driveFileId: row.driveFileId, mimeType: row.mimeType, uploadedAt: transaction.updatedAt }] : [];
          const documents = [...uploadedDocuments].reverse().concat(row.documents || [], legacyDocument);
          const latest = documents[0];
          return { ...row, attachment: latest.name, driveFileId: latest.driveFileId, mimeType: latest.mimeType, documents };
        });
      }
      const response = await fetch(`/api/transactions/${transaction._id}/checklist`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checklist: rowsToSave }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save checklist');
      setPendingFiles({});
      setRows(checklistWithDefaults(result.checklist));
      onUpdated(result);
      setMessage('Checklist saved successfully.');
    } catch (error) { setMessage(error.message); } finally { setSaving(false); }
  };
  const shownRows = rows.filter(row => !hiddenChecklistIds.has(Number(row.id)));
  const allowedRows = user.role === 'admin' ? shownRows : shownRows.filter(row => !adminOnlyChecklistIds.has(Number(row.id)));
  const visibleRows = filter === 'All Statuses' ? allowedRows : allowedRows.filter(row => row.status === filter);
  return <div className="checklist-form">
    <div className="checklist-heading"><div><span className="eyebrow">{readOnly ? 'Compliance Documents (View Only)' : 'Compliance Documents'}</span><h2>Sales/Buyer Documentation</h2></div><select value={filter} onChange={e => setFilter(e.target.value)}><option>All Statuses</option><option>Incomplete</option><option>Completed</option><option>Required</option><option>If Applicable</option></select></div>
    <div className="checklist-table-wrap"><table className="checklist-table"><thead><tr><th>#</th><th>Documentation</th><th>Status</th><th>Docs</th><th>Comments</th><th>Attachment</th></tr></thead><tbody>
      {visibleRows.map((row, rowIndex) => <Fragment key={row.id}>
        {row.documentation === 'Listing Agreement' && <tr className="checklist-section-row"><td colSpan="6">Listing Document Name</td></tr>}
        {adminOnlyChecklistIds.has(Number(row.id)) && !adminOnlyChecklistIds.has(Number(visibleRows[rowIndex - 1]?.id)) && <tr className="checklist-section-row"><td colSpan="6">Office Document <small>(Admin Use Only)</small></td></tr>}
        <tr>
          <td>{checklistDisplayNumber(row.id)}.</td><td><strong>{row.documentation}</strong>{adminOnlyChecklistIds.has(Number(row.id)) && <small className="admin-only-tag"> (Admin Use Only)</small>}</td>
          <td><select className={`status-select status-${row.status.toLowerCase().replace(' ', '-')}`} value={row.status} disabled={readOnly} onChange={e => update(row.id, 'status', e.target.value)}><option>Incomplete</option><option>Completed</option><option>Required</option><option>If Applicable</option></select></td>
          <td>{row.driveFileId ? <span className="document-count">📎 {(row.documents || []).length || 1}</span> : <span className={row.attachment ? 'doc-attached' : 'doc-empty'} title={row.attachment || 'No document'}>{row.attachment ? '📎' : '—'}</span>}</td>
          <td><textarea value={row.comments} disabled={readOnly} readOnly={readOnly} onChange={e => update(row.id, 'comments', e.target.value)} placeholder={readOnly ? '—' : 'Add comments'} /></td>
          <td><div className="attachment-actions">{!readOnly && <label className="attach-button">{row.attachment || pendingFiles[row.id]?.length ? 'Upload More' : 'Attach'}<input type="file" multiple onChange={e => { const files = [...e.target.files]; if (files.some(file => file.size > 20 * 1024 * 1024)) { setMessage('Each file must be 20 MB or smaller'); e.target.value = ''; return; } setPendingFiles(current => ({ ...current, [row.id]: files })); }} /></label>}{pendingFiles[row.id]?.length > 0 && <span className="pending-file-count">{pendingFiles[row.id].length} file(s) selected</span>}<div className="document-history">{(row.documents?.length ? row.documents : row.driveFileId ? [{ name: row.attachment, driveFileId: row.driveFileId, uploadedAt: transaction.updatedAt }] : []).map((document, documentIndex) => <div className="document-version-row" key={document.driveFileId}><div className="document-version-info"><strong title={document.name}>{document.name || `Document ${documentIndex + 1}`}</strong><div><small>{documentDate(document.uploadedAt)}</small><em className={documentIndex === 0 ? 'new-version' : 'old-version'}>{documentIndex === 0 ? 'New' : 'Old'}</em></div></div><div className="document-version-actions"><a className="view-document-button" href={`/api/transactions/${transaction._id}/checklist/${row.id}/document/${document.driveFileId}`} target="_blank" rel="noreferrer">View</a>{user.role === 'admin' && !readOnly && <button className="remove-document-button" type="button" title="Delete attachment" onClick={() => removeDocument(row.id, document.driveFileId, document.name)}><Trash2 size={12} /><span>Delete</span></button>}</div></div>)}</div></div></td>
        </tr>
      </Fragment>)}
    </tbody></table></div>
    {readOnly ? (
      <div className="contact-actions">
        <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Compliance checklist cannot be edited.</p>
      </div>
    ) : (
      <div className="contact-actions">{message && <p className={message.includes('successfully') ? 'success' : 'error'}>{message}</p>}<button className="primary" type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Checklist'}</button></div>
    )}
  </div>;
}

const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return dateStr;
  const parts = String(dateStr).split(/[-T :]/);
  if (parts.length >= 3 && parts[0].length === 4) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const hours = parts[3] ? parseInt(parts[3], 10) : 0;
    const minutes = parts[4] ? parseInt(parts[4], 10) : 0;
    return new Date(year, month, day, hours, minutes);
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
};

const formatReceiptDateTime = (val) => {
  if (!val) return '—';
  const d = parseLocalDate(val);
  if (!d) return String(val);
  const datePart = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (String(val).includes('T') && String(val).split('T')[1]) {
    const timePart = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${datePart} ${timePart}`;
  }
  return datePart;
};

const formatDateWithOrdinal = (dateStr) => {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  if (!d) return String(dateStr);
  const month = d.toLocaleString('en-US', { month: 'long' });
  const day = d.getDate();
  const year = d.getFullYear();
  const ordinal = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
  return `${month} ${day}${ordinal}, ${year}`;
};

const formatCAD = (amount) => {
  if (amount === '' || amount === null || amount === undefined || isNaN(Number(amount))) return '$0.00';
  return Number(amount).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
};

function ReceiptDocument({ receipt }) {
  if (!receipt) return null;
  return (
    <div className="exact-receipt-doc">
      <div className="receipt-header-banner">
        <div className="receipt-logo-container">
          <img src="/logo.png" alt="AMMAX REALTY INC." className="receipt-logo-img" />
        </div>
        <div className="receipt-title-text">RECEIPT</div>
      </div>

      <div className="receipt-disclaimer-block">
        <p>IF DEPOSIT MONEY IS NOT CERTIFIED, FUNDS MAY ONLY BE REIMBURSED 15 BANKING DAYS FROM DATE OF DEPOSIT</p>
        <p>ACCEPTANCE OF THIS DEPOSIT AND ISSUANCE OF THIS RECEIPT DOES NOT VOID THE SELLER'S/LANDLORD'S RIGHT TO CANCEL THE TRANSACTION IF SUCH DEPOSIT WAS NOT DELIVERED AS PER THE EXACT TERMS OF THE AGREEMENT.</p>
      </div>

      <table className="receipt-data-table">
        <tbody>
          <tr>
            <td className="receipt-label-cell">DATE &amp; TIME:</td>
            <td className="receipt-value-cell">{formatReceiptDateTime(receipt.dateTime)}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">BRANCH:</td>
            <td className="receipt-value-cell">{receipt.branch || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">ITEM RECEIVED:</td>
            <td className="receipt-value-cell">{receipt.itemReceived || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">FROM:</td>
            <td className="receipt-value-cell">{receipt.from || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">AMOUNT:</td>
            <td className="receipt-value-cell">{formatCAD(receipt.amount)}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">PAYABLE TO:</td>
            <td className="receipt-value-cell">{receipt.payableTo || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">REGARDING:</td>
            <td className="receipt-value-cell">{receipt.regarding || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">AMMAX AGENT NAME:</td>
            <td className="receipt-value-cell">{receipt.agentName || '—'}</td>
          </tr>
          <tr>
            <td className="receipt-label-cell">RECEIVED BY:</td>
            <td className="receipt-value-cell">{receipt.receivedBy || '—'}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function InvoiceDocument({ invoice, transaction }) {
  if (!invoice) return null;
  const amountNum = Number(invoice.amount) || 0;
  const hstRate = invoice.hstPercent !== '' && invoice.hstPercent !== undefined ? Number(invoice.hstPercent) : 13;
  const hstAmount = (amountNum * hstRate) / 100;
  const balanceDue = amountNum + hstAmount;

  return (
    <div className="exact-invoice-doc">
      <div className="invoice-header-top">
        <div className="invoice-header-logo">
          <img src="/logo.png" alt="AMMAX REALTY INC." className="invoice-logo-img" />
        </div>
        <div className="invoice-header-brokerage">
          <div className="invoice-brokerage-title">AMMAX REALTY INC.</div>
          <div className="invoice-brokerage-sub">Brokerage</div>
          <div className="invoice-brokerage-line">3001 Markham Road #20, Scarborough, ON M1X 1L6</div>
          <div className="invoice-brokerage-line">Phone: (416) 822-2842 | behomeowner@gmail.com</div>
        </div>
      </div>

      <div className="invoice-gold-divider"></div>

      <div className="invoice-title-row">
        <div>
          <h1 className="invoice-main-title">INVOICE</h1>
          <div className="invoice-main-sub">Payment Receipt</div>
        </div>
        <div className="invoice-meta-table">
          <div className="invoice-meta-row">
            <span className="invoice-meta-label">Invoice No.</span>
            <strong className="invoice-meta-value">{invoice.invoiceNumber || '—'}</strong>
          </div>
          <div className="invoice-meta-row">
            <span className="invoice-meta-label">Date Issued:</span>
            <span className="invoice-meta-value">{formatDateWithOrdinal(invoice.dateIssued)}</span>
          </div>
          <div className="invoice-meta-row">
            <span className="invoice-meta-label">Closing Date:</span>
            <span className="invoice-meta-value">{formatDateWithOrdinal(invoice.closingDate)}</span>
          </div>
          <div className="invoice-meta-row">
            <span className="invoice-meta-label">Agreement Date:</span>
            <span className="invoice-meta-value">{formatDateWithOrdinal(invoice.agreementDate)}</span>
          </div>
        </div>
      </div>

      <div className="invoice-grey-boxes-grid">
        <div className="invoice-grey-box">
          <div className="invoice-box-heading">BILLED TO</div>
          <div className="invoice-box-line"><span>Name :</span> <span>{invoice.billedToName || '—'}</span></div>
          <div className="invoice-box-line"><span>Address :</span> <span>{invoice.billedToAddress || '—'}</span></div>
          <div className="invoice-box-line"><span>Tel :</span> <span>{invoice.billedToTel || '—'}</span></div>
          {invoice.billedToEmail && <div className="invoice-box-line"><span>Email :</span> <span>{invoice.billedToEmail}</span></div>}
        </div>
        <div className="invoice-grey-box">
          <div className="invoice-box-heading">PROPERTY / CLIENT DETAILS</div>
          <div className="invoice-box-line"><span>Address:</span> <span>{invoice.propertyAddress || transaction?.address || '—'}</span></div>
          <div className="invoice-box-line"><span>Clients:</span> <span>{invoice.clientNames || '—'}</span></div>
        </div>
      </div>

      <table className="invoice-items-table">
        <thead>
          <tr>
            <th className="invoice-th-desc">DESCRIPTION</th>
            <th className="invoice-th-qty">QTY</th>
            <th className="invoice-th-rate">RATE</th>
            <th className="invoice-th-amount">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="invoice-td-desc">
              <div className="invoice-item-title">{invoice.descriptionTitle || 'Real Estate Commission'}</div>
              <div className="invoice-item-addr">{invoice.descriptionAddress || transaction?.address || ''}</div>
              <div className="invoice-item-note">{invoice.descriptionNote || ''}</div>
            </td>
            <td className="invoice-td-qty">{invoice.qty || 1}</td>
            <td className="invoice-td-rate">{formatCAD(invoice.rate)}</td>
            <td className="invoice-td-amount">{formatCAD(invoice.amount)}</td>
          </tr>
        </tbody>
      </table>

      <div className="invoice-totals-wrapper">
        <div className="invoice-totals-container">
          <div className="invoice-totals-line">
            <span className="invoice-totals-label">Subtotal:</span>
            <span className="invoice-totals-value">{formatCAD(invoice.amount)}</span>
          </div>
          <div className="invoice-totals-line hst-line">
            <div className="invoice-hst-labels">
              <span>HST ({invoice.hstPercent || 13}%):</span>
              <small>(Harmonized Sales Tax No {invoice.taxNumber || '773580436 RT0001'})</small>
            </div>
            <span className="invoice-totals-value">{formatCAD(hstAmount)}</span>
          </div>
          <div className="invoice-balance-due-box">
            <span className="invoice-balance-label">BALANCE DUE:</span>
            <span className="invoice-balance-amount">{formatCAD(balanceDue)}</span>
          </div>
        </div>
      </div>

      <div className="invoice-payment-section">
        <div className="invoice-payment-heading">PAYMENT DETAILS</div>
        <div className="invoice-payment-sub">We prefer Commission Payments via EFT (Electronic Funds Transfer)</div>
        <div className="invoice-payment-details-box">
          <div className="invoice-payment-col">
            <div className="invoice-payment-block-title">EFT / DIRECT DEPOSIT</div>
            <div><strong>Financial Institution:</strong> RBC Royal Bank</div>
            <div><strong>Address:</strong> 200 Bay Street, Toronto, ON M5J 2T6</div>
            <div><strong>Institution No.:</strong> 003</div>
            <div><strong>Transit No.:</strong> 00002</div>
            <div><strong>Account No.:</strong> 1081587</div>
          </div>
          <div className="invoice-payment-col">
            <div className="invoice-payment-block-title">CHEQUE</div>
            <div>Make payable to: AMMAX REALTY INC., Brokerage</div>

            <div className="invoice-payment-block-title" style={{ marginTop: '10px' }}>WIRE TRANSFER</div>
            <div>Please add $17.00 to cover bank service fees.</div>

            <div className="invoice-payment-block-title" style={{ marginTop: '10px' }}>EFT RECEIPT</div>
            <div>Please send confirmation to: behomeowner@gmail.com</div>
          </div>
        </div>
      </div>

      <div className="invoice-footer-section">
        <div className="invoice-footer-line"></div>
        <div className="invoice-footer-brokerage">AMMAX REALTY INC., Brokerage | 3001 Markham Road #20, Scarborough, ON M1X 1L6 | (416) 822-2842</div>
        <div className="invoice-footer-slogan">Opening Doors to an Exquisite Future</div>
      </div>
    </div>
  );
}

function ReceiptsTab({ transaction, onUpdated, user, onPreview, onPrint, readOnly = false }) {
  const currentLocalDateTime = () => {
    const now = new Date();
    const pad = value => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };
  const getInitialForm = () => ({
    id: '',
    dateTime: currentLocalDateTime(),
    branch: transaction.office || '',
    itemReceived: '',
    from: '',
    amount: '',
    payableTo: '',
    regarding: transaction.address || '',
    agentName: transaction.buyerAgent || transaction.agent || '',
    receivedBy: ''
  });

  const [form, setForm] = useState(getInitialForm);
  const [editId, setEditId] = useState('');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const receiptsList = Array.isArray(transaction.receipts) ? transaction.receipts : [];

  const update = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
  };

  const handleEdit = (receipt) => {
    setForm({ ...receipt });
    setEditId(receipt.id);
    setAlert({ type: 'success', text: `Editing receipt from ${receipt.from || receipt.dateTime}` });
  };

  const handleReset = () => {
    setForm(getInitialForm());
    setEditId('');
    setAlert(null);
  };

  const save = async (e) => {
    e.preventDefault();
    if (readOnly) return;
    setAlert(null);

    // Validate required fields
    const missing = [];
    if (!form.dateTime?.trim()) missing.push('Date & Time');
    if (!form.branch?.trim()) missing.push('Branch');
    if (!form.itemReceived?.trim()) missing.push('Item Received');
    if (!form.from?.trim()) missing.push('From (Payer)');
    if (!form.amount || Number(form.amount) <= 0) missing.push('Amount');
    if (!form.payableTo?.trim()) missing.push('Payable To');
    if (!form.regarding?.trim()) missing.push('Regarding (Property)');
    if (!form.agentName?.trim()) missing.push('Ammax Agent Name');
    if (!form.receivedBy?.trim()) missing.push('Received By');

    if (missing.length > 0) {
      setAlert({
        type: 'error',
        text: `Please fill in all required fields: ${missing.join(', ')}.`
      });
      return;
    }

    setSaving(true);
    try {
      let updatedReceipts = [];
      if (editId) {
        updatedReceipts = receiptsList.map(r => r.id === editId ? { ...form, updatedAt: new Date().toISOString() } : r);
      } else {
        const newReceipt = {
          ...form,
          id: 'rec_' + Date.now(),
          createdAt: new Date().toISOString()
        };
        updatedReceipts = [newReceipt, ...receiptsList];
      }

      const response = await fetch(`/api/transactions/${transaction._id}/receipts`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipts: updatedReceipts })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save receipt');

      onUpdated(result);
      setForm(getInitialForm());
      setEditId('');
      setAlert({
        type: 'success',
        text: editId ? 'Receipt updated successfully!' : 'Receipt added and saved to records successfully!'
      });
    } catch (error) {
      setAlert({ type: 'error', text: error.message || 'Could not save receipt.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (receiptId) => {
    if (readOnly) return;
    if (!window.confirm('Are you sure you want to delete this receipt?')) return;
    setSaving(true);
    try {
      const updatedReceipts = receiptsList.filter(r => r.id !== receiptId);
      const response = await fetch(`/api/transactions/${transaction._id}/receipts`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipts: updatedReceipts })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not delete receipt');
      onUpdated(result);
      if (editId === receiptId) {
        setForm(getInitialForm());
        setEditId('');
      }
      setAlert({ type: 'success', text: 'Receipt deleted successfully.' });
    } catch (error) {
      setAlert({ type: 'error', text: error.message || 'Could not delete receipt.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="records-layout">
      {/* Left Column: Form */}
      <section className="records-form-col">
        <div className="records-col-heading">
          <div>
            <span className="eyebrow">Receipt Entry</span>
            <h2>{editId ? 'Edit Receipt' : 'Add Receipt'}</h2>
          </div>
          {editId && <span className="records-badge">Editing Record</span>}
        </div>

        {alert && (
          <div className={`records-alert ${alert.type}`} role="alert">
            <div className="records-alert-content">
              {alert.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span>{alert.text}</span>
            </div>
            <button type="button" className="records-alert-close" onClick={() => setAlert(null)} title="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}

        <form onSubmit={save}>
          <div className="records-form-grid">
            <label>
              <span>Date &amp; Time <b>*</b></span>
              <input
                type="datetime-local"
                value={form.dateTime}
                onChange={e => update('dateTime', e.target.value)}
                required
              />
            </label>

            <label>
              <span>Branch <b>*</b></span>
              <input
                type="text"
                value={form.branch}
                onChange={e => update('branch', e.target.value)}
                placeholder="e.g. Toronto"
                required
              />
            </label>

            <label className="full-span">
              <span>Item Received <b>*</b></span>
              <input
                type="text"
                list="item-received-options"
                value={form.itemReceived}
                onChange={e => update('itemReceived', e.target.value)}
                placeholder="e.g. Bank Deposit, Certified Cheque, Wire Transfer"
                required
              />
              <datalist id="item-received-options">
                <option value="Bank Deposit" />
                <option value="Certified Cheque" />
                <option value="Bank Draft" />
                <option value="Wire Transfer" />
                <option value="EFT / Direct Deposit" />
              </datalist>
            </label>

            <label className="full-span">
              <span>From (Payer) <b>*</b></span>
              <input
                type="text"
                value={form.from}
                onChange={e => update('from', e.target.value)}
                placeholder="Names of buyers / payers"
                required
              />
            </label>

            <label>
              <span>Amount ($) <b>*</b></span>
              <input
                type="text"
                inputMode="decimal"
                value={formatNumberInput(form.amount)}
                onChange={e => update('amount', cleanNumberInput(e.target.value))}
                placeholder="e.g. 7,200.00"
                required
              />
            </label>

            <label>
              <span>Payable To <b>*</b></span>
              <input
                type="text"
                value={form.payableTo}
                onChange={e => update('payableTo', e.target.value)}
                required
              />
            </label>

            <label className="full-span">
              <span>Regarding (Property) <b>*</b></span>
              <input
                type="text"
                value={form.regarding}
                onChange={e => update('regarding', e.target.value)}
                placeholder="Property address"
                required
              />
            </label>

            <label>
              <span>Ammax Agent Name <b>*</b></span>
              <input
                type="text"
                value={form.agentName}
                onChange={e => update('agentName', e.target.value)}
                required
              />
            </label>

            <label>
              <span>Received By <b>*</b></span>
              <input
                type="text"
                value={form.receivedBy}
                onChange={e => update('receivedBy', e.target.value)}
                required
              />
            </label>
          </div>

          <div className="records-form-actions">
            {alert && <p className={alert.type}>{alert.text}</p>}
            {editId && (
              <button type="button" className="secondary" onClick={handleReset}>
                <RotateCcw size={13} style={{ marginRight: 5 }} /> Cancel
              </button>
            )}
            {readOnly ? (
              <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Receipts cannot be added or edited.</p>
            ) : (
              <button className="primary" disabled={saving}>
                {saving ? 'Saving…' : editId ? 'Update Receipt' : '+ Add Receipt'}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Right Column: Records List */}
      <section className="records-list-col">
        <div className="records-col-heading">
          <div>
            <span className="eyebrow">Records List</span>
            <h2>Added Receipts</h2>
          </div>
          <span className="records-badge">{receiptsList.length} {receiptsList.length === 1 ? 'Receipt' : 'Receipts'}</span>
        </div>

        {receiptsList.length === 0 ? (
          <div className="records-empty-card">
            <Receipt size={36} color="var(--brand)" style={{ opacity: 0.8 }} />
            <h4>No receipts created yet</h4>
            <p>Fill out the form on the left to generate and print receipts for this transaction.</p>
          </div>
        ) : (
          <div className="records-cards-container">
            {receiptsList.map((item) => (
              <article className={`record-card-item ${editId === item.id ? 'is-editing' : ''}`} key={item.id}>
                <div className="record-card-header">
                  <span className="record-type-tag">{item.itemReceived || 'Receipt'}</span>
                  <span className="record-amount-tag">{formatCAD(item.amount)}</span>
                </div>

                <div className="record-card-body">
                  <div className="record-card-prop full">
                    <span>From</span>
                    <strong>{item.from || '—'}</strong>
                  </div>
                  <div className="record-card-prop">
                    <span>Date &amp; Time</span>
                    <strong>{item.dateTime || '—'}</strong>
                  </div>
                  <div className="record-card-prop">
                    <span>Branch</span>
                    <strong>{item.branch || '—'}</strong>
                  </div>
                  <div className="record-card-prop">
                    <span>Agent</span>
                    <strong>{item.agentName || '—'}</strong>
                  </div>
                  <div className="record-card-prop">
                    <span>Received By</span>
                    <strong>{item.receivedBy || '—'}</strong>
                  </div>
                </div>

                <div className="record-card-actions">
                  <button
                    type="button"
                    className="record-act-btn print-btn"
                    onClick={() => onPrint(item)}
                    title="Print exact receipt"
                  >
                    <Printer size={13} /> Print
                  </button>
                  <button
                    type="button"
                    className="record-act-btn"
                    onClick={() => onPreview(item)}
                    title="Preview receipt"
                  >
                    <Eye size={13} /> Preview
                  </button>
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        className="record-act-btn"
                        onClick={() => handleEdit(item)}
                        title="Edit receipt"
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="record-act-btn delete-btn"
                        onClick={() => handleDelete(item.id)}
                        title="Delete receipt"
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function InvoicesTab({ transaction, onUpdated, user, onPreview, onPrint, readOnly = false }) {
  const getInitialForm = () => ({
    id: '',
    invoiceNumber: '',
    dateIssued: '',
    closingDate: transaction.closeOfDeal || '',
    agreementDate: transaction.acceptanceDate || '',
    billedToName: '',
    billedToAddress: '',
    billedToTel: '',
    billedToEmail: '',
    propertyAddress: transaction.address || '',
    clientNames: [transaction.buyer, transaction.seller].filter(Boolean).join(', '),
    descriptionTitle: 'Real Estate Commission',
    descriptionAddress: transaction.address || '',
    descriptionNote: transaction.address ? `Commission for ${transaction.address}` : '',
    qty: '1',
    rate: transaction.commission?.officeGrossCommission ?? '',
    amount: transaction.commission?.officeGrossCommission ?? '',
    hstPercent: '13',
    taxNumber: '773580436 RT0001',
    bankName: '',
    bankAddress: '',
    institutionNo: '',
    transitNo: '',
    accountNo: '',
    chequePayableTo: '',
    wireFeeNote: '',
    eftReceiptEmail: ''
  });

  const [form, setForm] = useState(getInitialForm);
  const [editId, setEditId] = useState('');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const reserveInvoiceNumber = async () => {
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/invoice-number`, { method: 'POST' });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Could not generate invoice number');
      setForm(current => ({ ...current, invoiceNumber: result.invoiceNumber }));
    } catch (error) { setAlert({ type: 'error', text: error.message }); }
  };
  useEffect(() => { if (!readOnly) reserveInvoiceNumber(); }, [transaction._id, readOnly]);

  const invoicesList = Array.isArray(transaction.invoices) ? transaction.invoices : [];

  const update = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
  };

  const amountNum = Number(form.amount) || 0;
  const hstRate = form.hstPercent !== '' && form.hstPercent !== undefined ? Number(form.hstPercent) : (amountNum ? 13 : 0);
  const hstAmount = (amountNum * hstRate) / 100;
  const balanceDue = amountNum + hstAmount;

  const handleEdit = (invoice) => {
    setForm({ ...invoice });
    setEditId(invoice.id);
    setAlert({ type: 'success', text: `Editing invoice #${invoice.invoiceNumber}` });
  };

  const handleReset = () => {
    setForm(getInitialForm());
    setEditId('');
    setAlert(null);
    reserveInvoiceNumber();
  };

  const save = async (e) => {
    e.preventDefault();
    if (readOnly) return;
    setAlert(null);
    if (!editId && !form.invoiceNumber) { setAlert({ type: 'error', text: 'Invoice number is not ready. Please reset the form and try again.' }); return; }

    // Validate required fields
    const missing = [];
    if (!form.dateIssued?.trim()) missing.push('Date Issued');
    if (!form.billedToName?.trim()) missing.push('Billed To (Name)');
    if (!form.propertyAddress?.trim()) missing.push('Property Address');
    if (!form.clientNames?.trim()) missing.push('Clients Name(s)');
    if (!form.descriptionTitle?.trim()) missing.push('Description Title');
    if (!form.amount || Number(form.amount) <= 0) missing.push('Rate');

    if (missing.length > 0) {
      setAlert({
        type: 'error',
        text: `Please fill in all required fields: ${missing.join(', ')}.`
      });
      return;
    }

    setSaving(true);
    try {
      let updatedInvoices = [];
      if (editId) {
        updatedInvoices = invoicesList.map(inv => inv.id === editId ? { ...form, updatedAt: new Date().toISOString() } : inv);
      } else {
        const newInvoice = {
          ...form,
          id: 'inv_' + Date.now(),
          createdAt: new Date().toISOString()
        };
        updatedInvoices = [newInvoice, ...invoicesList];
      }

      const response = await fetch(`/api/transactions/${transaction._id}/invoices`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoices: updatedInvoices })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save invoice');

      onUpdated(result);
      setForm(getInitialForm());
      setEditId('');
      reserveInvoiceNumber();
      setAlert({
        type: 'success',
        text: editId ? 'Invoice updated successfully!' : 'Invoice generated and saved to records successfully!'
      });
    } catch (error) {
      setAlert({ type: 'error', text: error.message || 'Could not save invoice.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (invoiceId) => {
    if (readOnly) return;
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    setSaving(true);
    try {
      const updatedInvoices = invoicesList.filter(inv => inv.id !== invoiceId);
      const response = await fetch(`/api/transactions/${transaction._id}/invoices`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoices: updatedInvoices })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not delete invoice');
      onUpdated(result);
      if (editId === invoiceId) {
        setForm(getInitialForm());
        setEditId('');
      }
      setAlert({ type: 'success', text: 'Invoice deleted successfully.' });
    } catch (error) {
      setAlert({ type: 'error', text: error.message || 'Could not delete invoice.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="records-layout">
      {/* Left Column: Form */}
      <section className="records-form-col">
        <div className="records-col-heading">
          <div>
            <span className="eyebrow">Invoice Generator</span>
            <h2>{editId ? 'Edit Invoice' : 'Create Invoice'}</h2>
          </div>
          {editId && <span className="records-badge">Editing Record</span>}
        </div>

        {alert && (
          <div className={`records-alert ${alert.type}`} role="alert">
            <div className="records-alert-content">
              {alert.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span>{alert.text}</span>
            </div>
            <button type="button" className="records-alert-close" onClick={() => setAlert(null)} title="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}

        <form onSubmit={save}>
          <div className="records-subheading">Invoice &amp; Dates</div>
          <div className="records-form-grid">
            <label>
              <span>Invoice No.</span>
              <input
                type="text"
                value={form.invoiceNumber}
                placeholder="Assigned automatically when saved"
                readOnly
              />
            </label>

            <label>
              <span>Date Issued <b>*</b></span>
              <input
                type="date"
                value={form.dateIssued}
                onChange={e => update('dateIssued', e.target.value)}
                required
              />
            </label>

            <label>
              <span>Closing Date</span>
              <input
                type="date"
                value={form.closingDate}
                onChange={e => update('closingDate', e.target.value)}
              />
            </label>

            <label>
              <span>Agreement Date</span>
              <input
                type="date"
                value={form.agreementDate}
                onChange={e => update('agreementDate', e.target.value)}
              />
            </label>
          </div>

          <div className="records-subheading">Billed To</div>
          <div className="records-form-grid">
            <label className="full-span">
              <span>Billed To Name <b>*</b></span>
              <input
                type="text"
                value={form.billedToName}
                onChange={e => update('billedToName', e.target.value)}
                placeholder="e.g. Royal Lepage your community Realty"
                required
              />
            </label>

            <label className="full-span">
              <span>Billed To Address</span>
              <input
                type="text"
                value={form.billedToAddress}
                onChange={e => update('billedToAddress', e.target.value)}
                placeholder="e.g. 8854 Yonge St, Richmond Hill, ON L4C 0T4"
              />
            </label>

            <label>
              <span>Tel</span>
              <input
                type="text"
                value={form.billedToTel}
                onChange={e => update('billedToTel', e.target.value)}
                placeholder="e.g. 905 731 2000"
              />
            </label>

            <label>
              <span>Email</span>
              <input
                type="email"
                value={form.billedToEmail}
                onChange={e => update('billedToEmail', e.target.value)}
                placeholder="e.g. office@royallepage.ca"
              />
            </label>
          </div>

          <div className="records-subheading">Property &amp; Client Details</div>
          <div className="records-form-grid">
            <label className="full-span">
              <span>Property Address <b>*</b></span>
              <input
                type="text"
                value={form.propertyAddress}
                onChange={e => update('propertyAddress', e.target.value)}
                required
              />
            </label>

            <label className="full-span">
              <span>Clients Name(s) <b>*</b></span>
              <input
                type="text"
                value={form.clientNames}
                onChange={e => update('clientNames', e.target.value)}
                placeholder="Client / Buyer / Seller Names"
                required
              />
            </label>
          </div>

          <div className="records-subheading">Line Item &amp; Commission Calculation</div>
          <div className="records-form-grid">
            <label className="full-span">
              <span>Description Title <b>*</b></span>
              <input
                type="text"
                value={form.descriptionTitle}
                onChange={e => update('descriptionTitle', e.target.value)}
                required
              />
            </label>

            <label className="full-span">
              <span>Description Note / Formula</span>
              <input
                type="text"
                value={form.descriptionNote}
                onChange={e => update('descriptionNote', e.target.value)}
                placeholder="e.g. 2.5% net of HST of purchase price $ 1,240,000.00"
              />
            </label>

            <label>
              <span>Price ($)</span>
              <input
                type="text"
                inputMode="decimal"
                value={formatNumberInput(form.rate)}
                onChange={e => update('rate', cleanNumberInput(e.target.value))}
                placeholder="Base rate / price"
              />
            </label>

            <label>
              <span>Rate ($) <b>*</b></span>
              <input
                type="text"
                inputMode="decimal"
                value={formatNumberInput(form.amount)}
                onChange={e => update('amount', cleanNumberInput(e.target.value))}
                placeholder="Commission amount"
                required
              />
            </label>

            <label>
              <span>HST Rate (%)</span>
              <input
                type="number"
                step="0.1"
                value={form.hstPercent}
                onChange={e => update('hstPercent', e.target.value)}
              />
            </label>

            <input type="hidden" name="taxNumber" value={form.taxNumber || ''} />

            <div className="full-span records-calc-preview">
              <div>
                <span>Subtotal: {formatCAD(form.amount)} + HST ({form.hstPercent}%): {formatCAD(hstAmount)}</span>
              </div>
              <div className="balance-badge">
                <span>BALANCE DUE:</span>
                <strong>{formatCAD(balanceDue)}</strong>
              </div>
            </div>
          </div>

          <div className="records-form-actions">
            {alert && <p className={alert.type}>{alert.text}</p>}
            {editId && (
              <button type="button" className="secondary" onClick={handleReset}>
                <RotateCcw size={13} style={{ marginRight: 5 }} /> Cancel
              </button>
            )}
            {readOnly ? (
              <p style={{ color: 'var(--muted)', fontSize: '13px' }}>View only mode. Invoices cannot be added or edited.</p>
            ) : (
              <button className="primary" disabled={saving}>
                {saving ? 'Saving…' : editId ? 'Update Invoice' : '+ Save Invoice'}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Right Column: Records List */}
      <section className="records-list-col">
        <div className="records-col-heading">
          <div>
            <span className="eyebrow">Records List</span>
            <h2>Added Invoices</h2>
          </div>
          <span className="records-badge">{invoicesList.length} {invoicesList.length === 1 ? 'Invoice' : 'Invoices'}</span>
        </div>

        {invoicesList.length === 0 ? (
          <div className="records-empty-card">
            <FileText size={36} color="var(--brand)" style={{ opacity: 0.8 }} />
            <h4>No invoices created yet</h4>
            <p>Use the form on the left to generate and print commission invoices for this deal.</p>
          </div>
        ) : (
          <div className="records-cards-container">
            {invoicesList.map((item) => {
              const itemAmt = Number(item.amount) || 0;
              const itemHst = (itemAmt * (Number(item.hstPercent) || 13)) / 100;
              const itemTotal = itemAmt + itemHst;

              return (
                <article className={`record-card-item ${editId === item.id ? 'is-editing' : ''}`} key={item.id}>
                  <div className="record-card-header">
                    <span className="record-type-tag">Invoice #{item.invoiceNumber || '—'}</span>
                    <span className="record-amount-tag invoice-due">{formatCAD(itemTotal)}</span>
                  </div>

                  <div className="record-card-body">
                    <div className="record-card-prop full">
                      <span>Billed To</span>
                      <strong>{item.billedToName || '—'}</strong>
                    </div>
                    <div className="record-card-prop">
                      <span>Date Issued</span>
                      <strong>{formatDateWithOrdinal(item.dateIssued)}</strong>
                    </div>
                    <div className="record-card-prop">
                      <span>Subtotal</span>
                      <strong>{formatCAD(item.amount)}</strong>
                    </div>
                    <div className="record-card-prop">
                      <span>Closing Date</span>
                      <strong>{formatDateWithOrdinal(item.closingDate)}</strong>
                    </div>
                    <div className="record-card-prop">
                      <span>HST ({item.hstPercent || 13}%)</span>
                      <strong>{formatCAD(itemHst)}</strong>
                    </div>
                  </div>

                  <div className="record-card-actions">
                    <button
                      type="button"
                      className="record-act-btn print-btn"
                      onClick={() => onPrint(item)}
                      title="Print exact invoice"
                    >
                      <Printer size={13} /> Print
                    </button>
                    <button
                      type="button"
                      className="record-act-btn"
                      onClick={() => onPreview(item)}
                      title="Preview invoice"
                    >
                      <Eye size={13} /> Preview
                    </button>
                    {!readOnly && (
                      <>
                        <button
                          type="button"
                          className="record-act-btn"
                          onClick={() => handleEdit(item)}
                          title="Edit invoice"
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="record-act-btn delete-btn"
                          onClick={() => handleDelete(item.id)}
                          title="Delete invoice"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

const vendorSubTotal = data => Math.round((Number(data.salePrice) || 0) * (Number(data.commissionRate) || 0)) / 100;
const vendorHst = data => Math.round(vendorSubTotal(data) * 13) / 100;

function RentalStatementDocument({ data }) {
  const hst = vendorHst(data);
  const total = vendorSubTotal(data) + hst;
  return <div className="rental-paper"><h1>AMMAX REALTY INC.</h1><h2>VENDOR STATEMENT</h2><div className="rental-document-fields"><p><b>Date:</b> {data.date}</p><p><b>To:</b> {data.landlord}</p><p><b>C/o:</b> {data.careOf}</p><p><b>Re:</b> {data.landlord} Lease to {data.tenant}</p><p><b>Address:</b> {data.address}</p><p><b>File:</b> {data.fileNumber}</p><p><b>Closing Date:</b> {data.closingDate}</p></div><p>Please note the closing date for this deal is {data.closingDate}. On closing the balance is due to {data.landlord}.</p><div className="rental-document-totals"><p><span>Received Deposit of:</span><b>{formatCAD(data.deposit)}</b></p><p><span>Sale Price:</span><b>{formatCAD(data.salePrice)}</b></p><p><span>Commission Rate:</span><b>{data.commissionRate !== undefined && data.commissionRate !== '' ? `${data.commissionRate}%` : '—'}</b></p><p><span>Sub Total:</span><b>{formatCAD(vendorSubTotal(data))}</b></p><p><span>H.S.T Receivable:</span><b>{formatCAD(hst)}</b></p><p><span>Total Commission:</span><b>{formatCAD(total)}</b></p><p><span>Balance due to Landlord:</span><b>{formatCAD((Number(data.deposit) || 0) - total)}</b></p></div><p>If you have any questions regarding this matter, please do not hesitate to call our office.</p><p>Sincerely,<br/>AMMAX REALTY INC BROKERAGE</p><footer>416-939-9378 &nbsp; | &nbsp; 416-822-2842 &nbsp; | &nbsp; www.ammax.ca &nbsp; | &nbsp; info@ammax.ca<br/>3001 MARKHAM RD UNIT#20, TORONTO ON M1X 1L6<br/>Better Future Starts Here!<br/>E. &amp; O.E.</footer></div>;
}

function RentalStatementForm({ transaction, onUpdated, readOnly, onPreview, onPrint }) {
  const [form, setForm] = useState(() => ({ date: new Date().toLocaleDateString('en-CA'), landlord: transaction.seller || '', tenant: transaction.buyer || '', careOf: transaction.address || '', address: transaction.address || '', fileNumber: transaction.dealNumber || '', closingDate: transaction.closeOfDeal || '', deposit: transaction.commission?.depositAmount ?? '', salePrice: transaction.salePrice ?? '', commissionRate: '', commission: transaction.commission?.officeGrossCommission ?? '', hst: '', ...(transaction.rentalStatement || {}) }));
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const subTotal = vendorSubTotal(form);
  const hst = vendorHst(form);
  const total = subTotal + hst;
  const save = async event => {
    event.preventDefault(); setSaving(true); setMessage('');
    try {
      const response = await fetch(`/api/transactions/${transaction._id}/rentalStatement`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rentalStatement: { ...form, subTotal, hst } }) });
      const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message || 'Could not save statement');
      onUpdated(result); setMessage('Statement saved successfully.');
    } catch (error) { setMessage(error.message); } finally { setSaving(false); }
  };
  return <form className="transaction-edit-form" onSubmit={save}><div className="section-heading"><span className="eyebrow">Vendor Statement</span><h2>Vendor Balance Statement</h2></div><div className="transaction-form-grid">{[['date','Date','date'],['landlord','Landlord / Vendor','text'],['careOf','C/o','text'],['tenant','Tenant','text'],['address','Property Address','text'],['fileNumber','File Number','text'],['closingDate','Closing Date','date'],['deposit','Received Deposit','number'],['salePrice','Sale Price','number'],['commissionRate','Commission Rate (%)','number']].map(([name,label,type]) => <label key={name}><span>{label}</span><input name={name} type={type} step={type === 'number' ? '0.01' : undefined} value={form[name]} onChange={update} readOnly={readOnly}/></label>)}<label><span>Sub Total</span><input readOnly value={formatCAD(subTotal)}/></label><label><span>HST Receivable (13%)</span><input readOnly value={formatCAD(hst)}/></label><label><span>Total Commission</span><input readOnly value={formatCAD(total)}/></label><label><span>Balance Due to Landlord</span><input readOnly value={formatCAD((Number(form.deposit) || 0) - total)}/></label></div><div className="contact-actions">{message && <p role="status">{message}</p>}<button type="button" className="secondary" onClick={() => onPreview({ ...form, subTotal, hst })}>Preview</button><button type="button" className="secondary" onClick={() => onPrint({ ...form, subTotal, hst })}>Print</button>{!readOnly && <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Statement'}</button>}</div></form>;
}

function TransactionDetail({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isEdit = searchParams.get('edit') === '1';
  const readOnly = !isEdit;
  const toggleMode = () => {
    setSearchParams(isEdit ? {} : { edit: '1' });
  };
  const [transaction, setTransaction] = useState(null);
  const [activeTab, setActiveTab] = useState('Transaction');
  const [loading, setLoading] = useState(true);
  const [dark, toggleTheme] = useThemePreference();
  const [previewDoc, setPreviewDoc] = useState(null);
  const [printingDoc, setPrintingDoc] = useState(null);

  useEffect(() => {
    fetch(`/api/transactions/${id}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setTransaction)
      .catch(() => setTransaction(false))
      .finally(() => setLoading(false));
  }, [id]);

  const triggerPrint = (type, data) => {
    setPrintingDoc({ type, data });
    setTimeout(() => {
      window.print();
    }, 180);
  };

  useEffect(() => {
    const handleAfterPrint = () => setPrintingDoc(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (loading) return <><Header dark={dark} toggleTheme={toggleTheme} user={user} onLogout={onLogout} /><main><div className="empty standalone"><h3>Loading transaction…</h3></div></main></>;
  if (!transaction) return <><Header dark={dark} toggleTheme={toggleTheme} user={user} onLogout={onLogout} /><main><div className="empty standalone"><h3>Transaction not found</h3><button className="text-button" onClick={() => navigate('/')}>← Back to transactions</button></div></main></>;
  const valueFor = key => {
    if (key === 'assignedAgent') return transaction.assignedAgent?.name || '—';
    if (key === 'salePrice' && transaction[key]) {
      return `$${Number(transaction[key]).toLocaleString('en-CA', { minimumFractionDigits: 2 })}`;
    }
    if (key === 'buyerAgent') {
      return transaction.buyerAgent || transaction.agent || '—';
    }
    if (key === 'sellerAgent') {
      return transaction.sellerAgent || '—';
    }
    if (key === 'coBuyerAgent') {
      return transaction.coBuyerAgent || (transaction.reviewer !== 'Unassigned' ? transaction.reviewer : '') || '—';
    }
    return transaction[key] || '—';
  };
  const visibleTabs = user.role === 'admin' ? ['Transaction', 'Contacts', 'Commission', 'Checklist', 'Receipt', 'Invoice', 'Vendor Balance Statement'] : ['Transaction', 'Contacts', 'Commission', 'Checklist'];

  return <>
    <Header dark={dark} toggleTheme={toggleTheme} user={user} onLogout={onLogout} />
    <main className="detail-page">
      <button className="back-link" onClick={() => navigate('/')}><ArrowLeft size={16} /> Back to transactions</button>
      <div className="record-title-row">
        <div><span className="eyebrow">Transaction Record</span><h1>{transaction.address?.split(',')[0]}</h1><p>{transaction.address?.split(',').slice(1).join(',').trim() || 'Real estate transaction'}</p></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div className="deal-status-selector">
            <span className="deal-status-label">Deal Status:</span>
            <select
              id="detail-deal-status"
              className={`deal-status-dropdown status-${getDealStatus(transaction) === 'Close Deal' ? 'closed' : 'open'}`}
              value={getDealStatus(transaction)}
              onChange={async (e) => {
                const newStatus = e.target.value;
                try {
                  const res = await fetch(`/api/transactions/${transaction._id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: newStatus })
                  });
                  if (res.ok) {
                    const updated = await res.json();
                    setTransaction(updated);
                  }
                } catch (err) {
                  console.error(err);
                }
              }}
              title="Change Deal Status"
            >
              <option value="Open Deal">Open Deal</option>
              <option value="Close Deal">Close Deal</option>
            </select>
          </div>
          <span className={`status-pill ${isEdit ? 'status-editing' : 'status-viewing'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {isEdit ? <Pencil size={13} /> : <Eye size={13} />}
            {isEdit ? 'Edit Mode' : 'View Only'}
          </span>
          <button
            type="button"
            className="secondary"
            onClick={toggleMode}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' }}
          >
            {isEdit ? <><Eye size={14} /> Switch to View Mode</> : <><Pencil size={14} /> Switch to Edit Mode</>}
          </button>
        </div>
      </div>
      <section className="record-panel">
        <div className="tabs" role="tablist">
          {visibleTabs.map(tab => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className={`summary-grid summary-grid-ordered ${user.role !== 'admin' ? 'summary-agent-view' : ''}`}>{summaryFields.filter(([, key]) => key !== 'assignedAgent' || user.role === 'admin').map(([label, key]) => <div className={`detail ${key === 'address' ? 'summary-address' : ''}`} key={key}><span>{label}</span><strong className={key === 'email' ? 'email-value' : ''}>{valueFor(key)}</strong></div>)}</div>
        {activeTab === 'Transaction' ? <TransactionEditForm transaction={transaction} onUpdated={setTransaction} readOnly={readOnly} onEditMode={() => setSearchParams({ edit: '1' })} />
          : activeTab === 'Contacts' ? <ContactsForm transaction={transaction} onUpdated={setTransaction} readOnly={readOnly} />
          : activeTab === 'Commission' ? <CommissionForm transaction={transaction} onUpdated={setTransaction} user={user} readOnly={readOnly} />
          : activeTab === 'Checklist' ? <ChecklistForm transaction={transaction} onUpdated={setTransaction} user={user} readOnly={readOnly} />
          : activeTab === 'Receipt' && user.role === 'admin' ? <ReceiptsTab transaction={transaction} onUpdated={setTransaction} user={user} readOnly={readOnly} onPreview={data => setPreviewDoc({ type: 'receipt', data })} onPrint={data => triggerPrint('receipt', data)} />
          : activeTab === 'Invoice' && user.role === 'admin' ? <InvoicesTab transaction={transaction} onUpdated={setTransaction} user={user} readOnly={readOnly} onPreview={data => setPreviewDoc({ type: 'invoice', data })} onPrint={data => triggerPrint('invoice', data)} />
          : activeTab === 'Vendor Balance Statement' && user.role === 'admin' ? <RentalStatementForm transaction={transaction} onUpdated={setTransaction} readOnly={readOnly} onPreview={data => setPreviewDoc({ type: 'rental', data })} onPrint={data => triggerPrint('rental', data)} /> : null}
      </section>
    </main>

    {/* Preview Modal */}
    {previewDoc && (
      <div className="preview-modal-backdrop" onClick={e => e.target === e.currentTarget && setPreviewDoc(null)}>
        <div className="preview-modal-header">
          <h3>
            <FileText size={18} color="var(--brand-dark)" />
            {previewDoc.type === 'receipt' ? 'Receipt Preview' : previewDoc.type === 'rental' ? 'Vendor Balance Statement Preview' : 'Invoice Preview'}
          </h3>
          <div className="preview-header-actions">
            <button
              type="button"
              className="primary"
              style={{ padding: '8px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={() => triggerPrint(previewDoc.type, previewDoc.data)}
            >
              <Printer size={15} /> Print Document
            </button>
            <button
              type="button"
              className="close"
              onClick={() => setPreviewDoc(null)}
              aria-label="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="preview-paper-sheet">
          {previewDoc.type === 'receipt' ? (
            <ReceiptDocument receipt={previewDoc.data} transaction={transaction} />
          ) : previewDoc.type === 'rental' ? <RentalStatementDocument data={previewDoc.data} /> : (
            <InvoiceDocument invoice={previewDoc.data} transaction={transaction} />
          )}
        </div>
      </div>
    )}

    {/* Print Mount - Rendered only when printing */}
    {printingDoc && (
      <div id="print-mount" className="print-mount">
        {printingDoc.type === 'receipt' ? (
          <ReceiptDocument receipt={printingDoc.data} transaction={transaction} />
        ) : printingDoc.type === 'rental' ? <RentalStatementDocument data={printingDoc.data} /> : (
          <InvoiceDocument invoice={printingDoc.data} transaction={transaction} />
        )}
      </div>
    )}
  </>;
}

function AgentNameInput({ name, value, onChange, agents, placeholder, required }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const names = [...new Set(agents.map(agent => agent.name).filter(Boolean))].filter(item => item.toLowerCase().includes(value.toLowerCase()));
  const choose = selected => { onChange({ target: { name, value: selected } }); setOpen(false); };
  return <div className="agent-name-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <div className="agent-name-input"><input name={name} value={value} placeholder={placeholder} required={required} autoComplete="off" role="combobox" aria-expanded={open} aria-controls={`${name}-options`} onFocus={() => setOpen(true)} onChange={event => { onChange(event); setActive(0); setOpen(true); }} onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowDown' && names.length) { event.preventDefault(); setOpen(true); setActive(current => Math.min(current + 1, names.length - 1)); }
      if (event.key === 'ArrowUp' && names.length) { event.preventDefault(); setActive(current => Math.max(current - 1, 0)); }
      if (event.key === 'Enter' && open && names[active]) { event.preventDefault(); choose(names[active]); }
    }} /><button type="button" className="agent-name-toggle" aria-label="Show agents" onClick={() => setOpen(current => !current)}><ChevronDown size={16} /></button></div>
    {open && <div className="agent-name-options" id={`${name}-options`} role="listbox">{names.length ? names.map((item, index) => <button type="button" role="option" aria-selected={index === active} key={item} onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}>{item}</button>) : <p>No matching agents. You can use the name you typed.</p>}</div>}
  </div>;
}

function TransactionModal({ onClose, onCreated, user }) {
  const [form, setForm] = useState(emptyForm);
  const [buyerNames, setBuyerNames] = useState(['']);
  const [sellerNames, setSellerNames] = useState(['']);
  const [agents, setAgents] = useState([]);
  const [dealPreview, setDealPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/agents')
      .then(readApiResponse)
      .then(items => {
        setAgents(items);
        if (user.role === 'admin' && items.length) {
          setForm(current => ({ ...current, assignedAgent: current.assignedAgent || items[0].id }));
        }
      })
      .catch(error => setError(error.message));
  }, [user.role]);
  useEffect(() => {
    fetch('/api/transactions/next-deal-number')
      .then(readApiResponse)
      .then(result => setDealPreview(result.dealNumber || ''))
      .catch(() => setDealPreview(''));
  }, []);
  const change = e => {
    const { name, value } = e.target;
    if (name === 'seller') {
      const { firstName, lastName } = splitSellerName(value);
      setForm(current => ({
        ...current,
        seller: value,
        sellerFirstName: firstName,
        sellerLastName: lastName
      }));
      return;
    }
    setForm(current => ({ ...current, [name]: name === 'salePrice' ? cleanNumberInput(value) : value }));
  };
  const updatePartyName = (party, index, value) => {
    const setter = party === 'buyer' ? setBuyerNames : setSellerNames;
    setter(current => current.map((name, nameIndex) => nameIndex === index ? value : name));
  };
  const resizePartyNames = (party, count) => {
    const setter = party === 'buyer' ? setBuyerNames : setSellerNames;
    setter(current => Array.from({ length: Math.max(1, Math.min(20, Number(count) || 1)) }, (_, index) => current[index] || ''));
  };
  const submit = async e => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const buyer = buyerNames.map(name => name.trim()).filter(Boolean).join(', ');
      const seller = sellerNames.map(name => name.trim()).filter(Boolean).join(', ');
      const { firstName, lastName } = splitSellerName(sellerNames.find(name => name.trim()) || '');
      const toPartyContact = name => ({ ...blankContact, ...splitSellerName(name) });
      const payload = {
        ...form,
        buyer,
        seller,
        buyerNames: buyerNames.map(name => name.trim()).filter(Boolean),
        sellerNames: sellerNames.map(name => name.trim()).filter(Boolean),
        agent: form.buyerAgent || form.agent || '',
        buyerAgent: form.buyerAgent || form.agent || '',
        sellerAgent: form.sellerAgent || '',
        sellerFirstName: firstName,
        sellerLastName: lastName,
        contacts: {
          ...(form.contacts || {}),
          buyer_tenant: buyerNames.map(toPartyContact),
          seller_landlord: sellerNames.map((name, index) => ({ ...toPartyContact(name), email: index === 0 ? form.email || '' : '' }))
        }
      };
      const response = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error('Unable to save transaction');
      onCreated(await response.json()); onClose();
    } catch (err) { setError(err.message); setSaving(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div className="modal-head">
        <div><span className="eyebrow">New Record</span><h2 id="form-title">Client details</h2><p>Enter the transaction and client information below.</p></div>
        <button className="close" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </div>
      <form onSubmit={submit}>
        <div className="form-grid">
          {fields.filter(([, , type]) => type === 'date').map(([name, label]) => <label key={name}><span>{label}</span><input name={name} type="date" value={form[name]} onChange={change} /></label>)}
          {user.role === 'admin' && <label><span>Assign Agent <b>*</b></span><select name="assignedAgent" value={form.assignedAgent} onChange={change} required><option value="">Select agent</option>{agents.map(agent => <option value={agent.id} key={agent.id}>{agent.name} — {agent.email}</option>)}</select></label>}
          {fields.filter(([, , type]) => type !== 'date').map(([name, label, type, options]) => {
            if (name === 'coBuyerAgent') {
              return (
                <div className="coagent-form-field" key={name}>
                  <span className="field-label">{label}</span>
                  <CoAgentMultiSelect
                    value={form.coBuyerAgent}
                    onChange={val => setForm(curr => ({ ...curr, coBuyerAgent: val }))}
                    agents={agents}
                  />
                </div>
              );
            }
            if (name === 'buyer' || name === 'seller') {
              const partyNames = name === 'buyer' ? buyerNames : sellerNames;
              return <Fragment key={name}>
                <label><span>How many {name === 'buyer' ? 'buyers' : 'sellers'}?</span><input type="number" min="1" max="20" value={partyNames.length} onChange={event => resizePartyNames(name, event.target.value)} /></label>
                {partyNames.map((partyName, index) => <label key={`${name}-${index}`}>
                  <span>{name === 'buyer' ? 'Buyer' : 'Seller'} {index + 1}{name === 'buyer' && index === 0 ? <b> *</b> : null}</span>
                  <input value={partyName} onChange={event => updatePartyName(name, index, event.target.value)} placeholder={name === 'buyer' ? options : label} required={name === 'buyer' && index === 0} />
                </label>)}
              </Fragment>;
            }
            return (
              <label className={name === 'address' && user.role !== 'admin' ? 'wide full-span-field' : type === 'textarea' ? 'wide' : ''} key={name}>
                <span>{label}{['address', 'agent', 'buyerAgent', 'buyer', 'email', 'dealRepresentation'].includes(name) && <b> *</b>}</span>
                {name === 'buyerAgent' || name === 'sellerAgent' ? <AgentNameInput name={name} value={form[name]} onChange={change} agents={agents} placeholder={options || ''} required={name === 'buyerAgent'} />
                  : name === 'dealNumber' ? <input value={dealPreview || 'Assigned automatically'} readOnly />
                  : name === 'salePrice' ? <input name={name} inputMode="decimal" value={formatNumberInput(form[name])} onChange={change} placeholder={options || ''} />
                    : type === 'textarea' ? <textarea name={name} value={form[name]} onChange={change} placeholder={options} required />
                      : type === 'select' ? <select name={name} value={form[name]} onChange={change} required={name === 'dealRepresentation'}>{name === 'dealRepresentation' && <option value="">Select deal type</option>}{options.map(o => <option key={o}>{o}</option>)}</select>
                        : <input name={name} type={type} value={form[name]} onChange={change} placeholder={options || ''} required={['address', 'agent', 'buyerAgent', 'buyer', 'email'].includes(name)} />}
              </label>
            );
          })}
        </div>
        {error && <p className="error">{error}. Please make sure the server is running.</p>}
        <div className="form-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Create Transaction'}</button></div>
      </form>
    </section>
  </div>;
}

function TransactionsPage({ user, onLogout }) {
  const [dark, toggleTheme] = useThemePreference();
  const [open, setOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [dealStatusFilter, setDealStatusFilter] = useState('');
  useEffect(() => {
    fetch('/api/transactions')
      .then(async response => {
        if (!response.ok) throw new Error((await response.json()).message || 'Could not load transactions');
        return response.json();
      })
      .then(setTransactions)
      .catch(error => setLoadError(error.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (user.role !== 'admin') return;
    fetch('/api/admin/users')
      .then(readApiResponse)
      .then(setAgents)
      .catch(() => setAgents([]));
  }, [user.role]);

  const handleSort = field => {
    if (sortField === field) {
      setSortOrder(current => current === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder(['salePrice', 'closeOfDeal', 'createdAt'].includes(field) ? 'desc' : 'asc');
    }
  };

  const filtered = transactions.filter(t => {
    const assignedAgentId = typeof t.assignedAgent === 'object' ? (t.assignedAgent?._id || t.assignedAgent?.id) : t.assignedAgent;
    const matchesAgent = !selectedAgent || String(assignedAgentId || '') === selectedAgent;
    const matchesStatus = !dealStatusFilter || getDealStatus(t) === dealStatusFilter;
    const matchesQuery = [t.address, t.buyer, t.seller, t.agent, t.buyerAgent, t.sellerAgent, t.dealNumber].some(v => String(v || '').toLowerCase().includes(query.toLowerCase()));
    return matchesAgent && matchesStatus && matchesQuery;
  });
  const displayedTransactions = sortTransactions(filtered, sortField, sortOrder);

  const deleteTransaction = async item => {
    const id = item._id || item.id;
    setDeleteError('');
    setDeletingId(id);
    try {
      const response = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not delete transaction');
      setTransactions(current => current.filter(transaction => (transaction._id || transaction.id) !== id));
      setDeleteTarget(null);
    } catch (error) { setDeleteError(error.message); }
    finally { setDeletingId(''); }
  };
  const downloadExcel = async () => {
    setExporting(true);
    try {
      const columns = [
        ['Deal Number', 'dealNumber'], ['Deal Status', item => getDealStatus(item)], ['Address', 'address'], ['Buyer Agent', item => item.buyerAgent || item.agent || ''], ['Seller Agent', item => item.sellerAgent || ''], ['Co Agent', 'coBuyerAgent'],
        ['Buyer', 'buyer'], ['Seller', 'seller'], ['Sale Price', item => item.salePrice ? Number(item.salePrice).toLocaleString('en-CA', { minimumFractionDigits: 2 }) : ''],
        ['Deal Type', 'type'], ['Deal (Representation)', 'dealRepresentation'], ['Acceptance Date', 'acceptanceDate'], ['Close of Deal', 'closeOfDeal'], ['Subject Removal Date', 'subjectRemovalDate'],
        ['Email', 'email'], ['Office', 'office'], ['Checklist Type', 'checklistType'],
        ['MLS Number', 'mlsNumber'], ['City', 'city'], ['Province', 'province'],
        ['Created By', item => item.createdBy?.name || ''], ['Created By Email', item => item.createdBy?.email || '']
      ];
      const escapeXml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      const cell = value => `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
      const header = `<Row>${columns.map(([label]) => cell(label)).join('')}</Row>`;
      const rows = displayedTransactions.map(item => `<Row>${columns.map(([, accessor]) => cell(typeof accessor === 'function' ? accessor(item) : item[accessor])).join('')}</Row>`).join('');
      const workbook = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Transactions"><Table>${header}${rows}</Table></Worksheet></Workbook>`;
      const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const filename = `ammax-transactions-${new Date().toISOString().slice(0, 10)}.xls`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { window.alert(error.message); }
    finally { setExporting(false); }
  };
  return <>
    <Header dark={dark} toggleTheme={toggleTheme} user={user} onLogout={onLogout} />
    <main>
      <div className="page-heading">
        <div><span className="eyebrow">Records Management</span><h1>Transactions</h1><p>Manage your real estate transaction records in one place.</p></div>
        <div className="page-heading-actions"><button className="secondary excel-download" type="button" onClick={downloadExcel} disabled={exporting}><Download size={17} /> {exporting ? 'Preparing Excel…' : 'Download in Excel'}</button><button className="primary create" onClick={() => setOpen(true)}><FilePlus2 size={17} /> Create Transaction</button></div>
      </div>
      <div className="toolbar">
        <div className="search"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search transactions" /></div>
        <div className="deal-status-filter">
          <label htmlFor="deal-status-filter-select" className="sort-label">Status:</label>
          <select
            id="deal-status-filter-select"
            className="sort-select"
            value={dealStatusFilter}
            onChange={e => setDealStatusFilter(e.target.value)}
          >
            <option value="">All Deals</option>
            <option value="Open Deal">Open Deal</option>
            <option value="Close Deal">Close Deal</option>
          </select>
        </div>
        {user.role === 'admin' && <div className="agent-filter"><label htmlFor="agent-filter-select" className="sort-label">Agent:</label><select id="agent-filter-select" className="sort-select" value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)}><option value="">All Agents</option>{agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name}{agent.isActive ? '' : ' (Inactive)'}</option>)}</select></div>}
        <div className="sort-controls">
          <label htmlFor="sort-field-select" className="sort-label">Sort by:</label>
          <select
            id="sort-field-select"
            value={sortField}
            onChange={e => handleSort(e.target.value)}
            className="sort-select"
          >
            <option value="createdAt">Date Created</option>
            <option value="address">Address</option>
            <option value="buyer">Buyer</option>
            <option value="agent">Agent</option>
            <option value="closeOfDeal">Close of Deal</option>
            <option value="salePrice">Sale Price</option>
            <option value="type">Type</option>
            <option value="dealNumber">Deal Number</option>
          </select>
          <button
            type="button"
            className="sort-order-btn"
            onClick={() => setSortOrder(current => current === 'asc' ? 'desc' : 'asc')}
            title={`Sort direction: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
          >
            {sortOrder === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
            <span>{sortOrder === 'asc' ? 'ASC' : 'DESC'}</span>
          </button>
        </div>
        <span>{displayedTransactions.length} {displayedTransactions.length === 1 ? 'record' : 'records'}</span>
      </div>
      {loading ? <div className="empty"><div className="empty-icon"><CalendarDays /></div><h3>Loading transactions…</h3></div>
        : loadError ? <div className="empty"><div className="empty-icon"><X /></div><h3>Transactions could not be loaded</h3><p>{loadError}. Please check the MongoDB connection.</p></div>
          : displayedTransactions.length ? <div className={`transaction-list ${deletingId ? 'is-deleting' : ''}`}>{displayedTransactions.map(t => <TransactionCard key={t._id || t.id} item={t} onDelete={item => { setDeleteError(''); setDeleteTarget(item); }} showOwner={user.role === 'admin'} sortField={sortField} sortOrder={sortOrder} onSort={handleSort} />)}</div>
            : <div className="empty"><div className="empty-icon"><Building2 /></div><h3>{query || selectedAgent ? 'No matching transaction found' : 'No transaction found'}</h3><p>{query || selectedAgent ? 'Try a different search term or agent.' : 'Create your first transaction to see it listed here.'}</p>{!query && !selectedAgent && <button className="text-button" onClick={() => setOpen(true)}>Create a transaction →</button>}</div>}
    </main>
    {open && <TransactionModal user={user} onClose={() => setOpen(false)} onCreated={item => setTransactions([item, ...transactions])} />}
    {deleteTarget && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !deletingId) setDeleteTarget(null); }} onKeyDown={event => { if (event.key === 'Escape' && !deletingId) setDeleteTarget(null); }}><section className="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description"><div className="delete-dialog-icon"><Trash2 size={22} /></div><span className="eyebrow">Delete transaction</span><h2 id="delete-dialog-title">Delete this record?</h2><p id="delete-dialog-description">You are about to permanently delete this transaction. This action cannot be undone.</p><div className="delete-dialog-record"><span>Transaction</span><strong>{deleteTarget.address}</strong>{deleteTarget.dealNumber && <small>Deal {deleteTarget.dealNumber}</small>}</div>{deleteError && <p className="error" role="alert">{deleteError}</p>}<div className="delete-dialog-actions"><button type="button" className="secondary" autoFocus disabled={!!deletingId} onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="delete-dialog-confirm" disabled={!!deletingId} onClick={() => deleteTransaction(deleteTarget)}><Trash2 size={15}/>{deletingId ? 'Deleting…' : 'Delete transaction'}</button></div></section></div>}
  </>;
}

function AdminUsersPage({ user, onLogout }) {
  const [dark, toggleTheme] = useThemePreference();
  const [agents, setAgents] = useState([]); const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState(''); const [loading, setLoading] = useState(true);
  const [editingAgent, setEditingAgent] = useState(null); const [editForm, setEditForm] = useState({ name: '', email: '' }); const [savingEdit, setSavingEdit] = useState(false);
  const load = () => fetch('/api/admin/users').then(readApiResponse).then(setAgents).catch(error => setMessage(error.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  const createAgent = async event => {
    event.preventDefault(); setMessage('');
    try { const response = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }); const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message); setAgents(current => [result, ...current]); setForm({ name: '', email: '', password: '' }); setMessage('Agent account created successfully.'); }
    catch (error) { setMessage(error.message); }
  };
  const toggleStatus = async agent => {
    const response = await fetch(`/api/admin/users/${agent.id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !agent.isActive }) });
    const result = await readApiResponse(response); if (!response.ok) return setMessage(result.message); setAgents(current => current.map(item => item.id === agent.id ? result : item));
  };
  const resetPassword = async agent => {
    const password = window.prompt(`Enter a temporary password for ${agent.name} (minimum 8 characters):`); if (!password) return;
    const response = await fetch(`/api/admin/users/${agent.id}/reset-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const result = await readApiResponse(response); setMessage(response.ok ? 'Password reset successfully.' : result.message);
  };
  const openEdit = agent => { setEditingAgent(agent); setEditForm({ name: agent.name, email: agent.email }); setMessage(''); };
  const saveEdit = async event => {
    event.preventDefault(); setSavingEdit(true);
    try {
      const response = await fetch(`/api/admin/users/${editingAgent.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) });
      const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message);
      setAgents(current => current.map(agent => agent.id === result.id ? result : agent)); setEditingAgent(null); setMessage('Agent details updated successfully.');
    } catch (error) { setMessage(error.message); } finally { setSavingEdit(false); }
  };
  const deleteAgent = async agent => {
    if (!window.confirm(`Permanently delete agent "${agent.name}"?\n\nTheir transaction records will remain available to administrators.`)) return;
    try {
      const response = await fetch(`/api/admin/users/${agent.id}`, { method: 'DELETE' });
      const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message);
      setAgents(current => current.filter(item => item.id !== agent.id));
      setMessage(`Agent deleted successfully. ${result.retainedTransactions || 0} transaction records were retained.`);
    } catch (error) { setMessage(error.message); }
  };
  return <><Header user={user} onLogout={onLogout} dark={dark} toggleTheme={toggleTheme}/><main className="admin-page"><div className="page-heading"><div><span className="eyebrow">Administration</span><h1>Agent Management</h1><p>Create and manage agent access.</p></div><Link className="secondary admin-back" to="/">Back to Transactions</Link></div>
    <section className="admin-create-card"><h2>Create Agent Account</h2><form onSubmit={createAgent}><input placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required/><input type="email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required/><PasswordInput minLength="8" placeholder="Temporary password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required/><button className="primary">Create Agent</button></form></section>
    {message && <p className={message.includes('successfully') ? 'success admin-message' : 'error admin-message'}>{message}</p>}
    <section className="admin-table-card"><div className="admin-table-title"><h2>Agents</h2><span>{agents.length} accounts</span></div>{loading ? <p>Loading agents…</p> : <div className="admin-table-wrap"><table><thead><tr><th>Agent</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>{agents.map(agent => <tr key={agent.id}><td><strong>{agent.name}</strong><small>{agent.email}</small></td><td><span className={`account-status ${agent.isActive ? 'active' : 'inactive'}`}>{agent.isActive ? 'Active' : 'Deactivated'}</span></td><td>{agent.lastLoginAt ? new Date(agent.lastLoginAt).toLocaleString() : 'Never'}</td><td><div className="admin-row-actions"><button className="secondary" onClick={() => openEdit(agent)}><Pencil size={13}/> Edit</button><button className="secondary" onClick={() => resetPassword(agent)}>Reset Password</button><button className={agent.isActive ? 'danger-outline' : 'secondary'} onClick={() => toggleStatus(agent)}>{agent.isActive ? 'Deactivate' : 'Activate'}</button><button className="danger-outline" onClick={() => deleteAgent(agent)}><Trash2 size={13}/> Delete</button></div></td></tr>)}</tbody></table></div>}</section>
  </main>{editingAgent && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setEditingAgent(null)}><section className="agent-edit-modal"><div className="modal-head"><div><span className="eyebrow">Agent Account</span><h2>Edit Agent</h2></div><button className="icon-button" type="button" onClick={() => setEditingAgent(null)}><X size={18}/></button></div><form onSubmit={saveEdit}><label><span>Full name</span><input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required/></label><label><span>Email address</span><input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} required/></label><div className="form-actions"><button type="button" className="secondary" onClick={() => setEditingAgent(null)}>Cancel</button><button className="primary" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save Changes'}</button></div></form></section></div>}
  </>;
}

function AdminLogsPage({ user, onLogout }) {
  const [dark, toggleTheme] = useThemePreference();
  const [logs, setLogs] = useState([]); const [date, setDate] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = () => { setLoading(true); fetch(`/api/admin/logs${date ? `?date=${date}` : ''}`).then(readApiResponse).then(setLogs).catch(error => setError(error.message)).finally(() => setLoading(false)); };
  useEffect(load, [date]);
  return <><Header user={user} onLogout={onLogout} dark={dark} toggleTheme={toggleTheme}/><main className="admin-page"><div className="page-heading"><div><span className="eyebrow">Administration</span><h1>Daily Activity Logs</h1><p>Review account, transaction, checklist and email activity.</p></div><div className="log-filters"><input type="date" value={date} onChange={e => setDate(e.target.value)}/><button className="secondary" onClick={() => setDate('')}>All Dates</button></div></div>{error && <p className="error">{error}</p>}<section className="admin-table-card">{loading ? <p>Loading logs…</p> : <div className="admin-table-wrap"><table><thead><tr><th>Date & Time</th><th>Action</th><th>Performed By</th><th>Target</th><th>Transaction</th></tr></thead><tbody>{logs.map(log => <tr key={log._id}><td>{new Date(log.createdAt).toLocaleString()}</td><td><span className="log-action">{log.action.replaceAll('.', ' ')}</span></td><td>{log.actor?.name || 'System'}<small>{log.actor?.email}</small></td><td>{log.targetUser?.name || '—'}<small>{log.targetUser?.email}</small></td><td>{log.transaction ? `${log.transaction.dealNumber || ''} ${log.transaction.address || ''}` : '—'}</td></tr>)}</tbody></table></div>}</section></main></>;
}

function AuthPage({ mode, onAuthenticated }) {
  const isSignup = mode === 'signup'; const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const submit = async event => {
    event.preventDefault(); setError('');
    if (isSignup && form.password !== form.confirmPassword) return setError('Passwords do not match');
    setSaving(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message || 'Authentication failed');
      onAuthenticated(result.user); navigate('/');
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  return <div className="auth-page"><div className="auth-brand"><img src="https://ammax.ca/logo.png" alt="AMMAX" /><span>AMMAX REALTY INC<span className="gold">.</span></span></div><section className="auth-card"><span className="eyebrow">Records Management</span><h1>Welcome back</h1><p>Sign in with the account provided by your administrator.</p><form onSubmit={submit}><label><span>Email Address</span><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required autoComplete="email" /></label><label><span>Password</span><PasswordInput minLength="8" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required autoComplete="current-password" /></label>{error && <p className="error">{error}</p>}<button className="primary auth-submit" disabled={saving}>{saving ? 'Please wait…' : 'Sign In'}</button></form></section></div>;
}

function PasswordChangePage({ user, onChanged, onLogout }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const submit = async event => {
    event.preventDefault(); setError('');
    if (form.newPassword !== form.confirmPassword) return setError('New passwords do not match');
    setSaving(true);
    try {
      const response = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const result = await readApiResponse(response); if (!response.ok) throw new Error(result.message);
      onChanged(result.user);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  return <div className="auth-page"><div className="auth-brand"><img src="https://ammax.ca/logo.png" alt="AMMAX" /><span>AMMAX REALTY INC<span className="gold">.</span></span></div><section className="auth-card"><span className="eyebrow">Account Security</span><h1>Set a new password</h1><p>Hi {user.name}. Your administrator issued a temporary password. Change it before continuing.</p><form onSubmit={submit}><label><span>Temporary password</span><PasswordInput value={form.currentPassword} onChange={e => setForm({ ...form, currentPassword: e.target.value })} required autoComplete="current-password" /></label><label><span>New password</span><PasswordInput minLength="8" value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} required autoComplete="new-password" /></label><label><span>Confirm new password</span><PasswordInput minLength="8" value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} required autoComplete="new-password" /></label>{error && <p className="error">{error}</p>}<button className="primary auth-submit" disabled={saving}>{saving ? 'Updating…' : 'Change Password'}</button><button type="button" className="text-button auth-logout" onClick={onLogout}>Sign out</button></form></section></div>;
}

export default function App() {
  const [user, setUser] = useState(null); const [checking, setChecking] = useState(true);
  useEffect(() => { fetch('/api/auth/me').then(response => response.ok ? response.json() : null).then(result => setUser(result?.user || null)).finally(() => setChecking(false)); }, []);
  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); setUser(null); };
  if (checking) return <div className="auth-loading"><img src="https://ammax.ca/logo.png" alt="AMMAX" /><p>Loading secure workspace…</p></div>;
  if (user?.mustChangePassword) return <PasswordChangePage user={user} onChanged={setUser} onLogout={logout} />;
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" onAuthenticated={setUser} />} />
    <Route path="/signup" element={<Navigate to="/login" replace />} />
    <Route path="/" element={user ? <TransactionsPage user={user} onLogout={logout} /> : <Navigate to="/login" replace />} />
    <Route path="/transactions/:id" element={user ? <TransactionDetail user={user} onLogout={logout} /> : <Navigate to="/login" replace />} />
    <Route path="/admin/users" element={user?.role === 'admin' ? <AdminUsersPage user={user} onLogout={logout}/> : <Navigate to="/" replace />} />
    <Route path="/admin/logs" element={user?.role === 'admin' ? <AdminLogsPage user={user} onLogout={logout}/> : <Navigate to="/" replace />} />
    <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
  </Routes>;
}
