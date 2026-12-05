import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchShiftHandovers,
  createShiftHandover,
  fetchStaff,
  fetchProperties,
  formatDate,
} from '../lib/api';
import WeekRoster from '../components/roster/WeekRoster';
import Modal, { ModalBody, ModalFooter, ButtonPrimary, ButtonSecondary, ModalError } from '../components/ui/Modal';
import { PageHeader, Badge, EmptyState, FormInput, FormSelect, FormTextarea, FormRow, TabBar } from '../components/ui/FormComponents';
import {
  HiOutlineCalendarDays,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlinePlus,
  HiOutlineClipboardDocumentList,
  HiOutlineDocumentText,
  HiOutlineTrash,
  HiOutlinePencilSquare,
  HiOutlineBuildingOffice2,
  HiOutlineExclamationTriangle,
  HiOutlineFunnel,
  HiOutlineClock,
  HiOutlineUser,
} from 'react-icons/hi2';

// ─── Helpers ──────────────────────────────────────────────────────────────────


function toDateStr(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}




const SHIFT_TYPES = [
  { id: 'morning', label: 'Morning', pill: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300', badge: 'warning' },
  { id: 'afternoon', label: 'Afternoon', pill: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300', badge: 'info' },
  { id: 'night', label: 'Night', pill: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300', badge: 'purple' },
  { id: 'sleepover', label: 'Sleepover', pill: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300', badge: 'default' },
];

const STATUSES = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function getShiftTypeConfig(type) {
  return SHIFT_TYPES.find((s) => s.id === type) || SHIFT_TYPES[0];
}

const TABS = [
  { id: 'roster', label: 'Roster', icon: HiOutlineCalendarDays },
  { id: 'handover', label: 'Handover Notes', icon: HiOutlineDocumentText },
];

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ShiftRoster() {
  const [activeTab, setActiveTab] = useState('roster');
  const [staff, setStaff] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  // Handover state
  const [handoverDate, setHandoverDate] = useState(toDateStr(new Date()));
  const [handoverPropertyFilter, setHandoverPropertyFilter] = useState('');
  const [handovers, setHandovers] = useState([]);
  const [handoverLoading, setHandoverLoading] = useState(false);
  const [showHandoverModal, setShowHandoverModal] = useState(false);

  const loadBase = useCallback(async () => {
    try {
      const [staffData, propData] = await Promise.all([
        fetchStaff('active'),
        fetchProperties('active'),
      ]);
      setStaff(staffData);
      setProperties(propData);
    } catch (err) {
      console.error('Failed to load base data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadBase(); }, [loadBase]);

  const loadHandovers = useCallback(async () => {
    if (activeTab !== 'handover') return;
    setHandoverLoading(true);
    try {
      const data = await fetchShiftHandovers(handoverPropertyFilter || undefined, handoverDate || undefined);
      setHandovers(data);
    } catch (err) {
      console.error('Failed to load handovers:', err);
    } finally {
      setHandoverLoading(false);
    }
  }, [activeTab, handoverDate, handoverPropertyFilter]);

  useEffect(() => {
    if (!loading) loadHandovers();
  }, [loadHandovers, loading]);

  const handleCreateHandover = async (data) => {
    await createShiftHandover(data);
    setShowHandoverModal(false);
    loadHandovers();
  };

  const staffMap = useMemo(() => {
    const m = {};
    staff.forEach((s) => { m[s.id] = s; });
    return m;
  }, [staff]);

  const propertyMap = useMemo(() => {
    const m = {};
    properties.forEach((p) => { m[p.id] = p; });
    return m;
  }, [properties]);

  const getStaffName = (id) => {
    const s = staffMap[id];
    return s ? `${s.first_name} ${s.last_name}` : 'Unknown';
  };

  const getPropertyName = (id) => {
    const p = propertyMap[id];
    return p ? p.name : '';
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-56" />
          <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded w-full" />
          <div className="h-96 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 max-w-full overflow-x-hidden">
      <PageHeader
        title="Shift Roster"
        subtitle="One roster for the house, week by week"
      />

      <div className="mt-6">
        <TabBar tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      <div className="mt-6">
        {activeTab === 'roster' ? (
          <WeekRoster staff={staff} />
        ) : (
          <HandoverTab
            handoverDate={handoverDate}
            setHandoverDate={setHandoverDate}
            handoverPropertyFilter={handoverPropertyFilter}
            setHandoverPropertyFilter={setHandoverPropertyFilter}
            handovers={handovers}
            handoverLoading={handoverLoading}
            properties={properties}
            getStaffName={getStaffName}
            getPropertyName={getPropertyName}
            onAddHandover={() => setShowHandoverModal(true)}
          />
        )}
      </div>

      {showHandoverModal && (
        <HandoverModal
          staff={staff}
          properties={properties}
          onSave={handleCreateHandover}
          onClose={() => setShowHandoverModal(false)}
        />
      )}
    </div>
  );
}


// ─── Handover Tab ─────────────────────────────────────────────────────────────

function HandoverTab({
  handoverDate,
  setHandoverDate,
  handoverPropertyFilter,
  setHandoverPropertyFilter,
  handovers,
  handoverLoading,
  properties,
  getStaffName,
  getPropertyName,
  onAddHandover,
}) {
  return (
    <div className="space-y-4">
      {/* Filters + add button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={handoverDate}
            onChange={(e) => setHandoverDate(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] text-slate-700 dark:text-slate-200"
          />
          <div className="relative">
            <select
              value={handoverPropertyFilter}
              onChange={(e) => setHandoverPropertyFilter(e.target.value)}
              className="appearance-none pl-8 pr-8 py-2 text-sm rounded-lg border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] text-slate-700 dark:text-slate-200"
            >
              <option value="">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <HiOutlineBuildingOffice2 className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
        <button
          onClick={onAddHandover}
          className="flex items-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 text-white rounded-lg font-medium text-sm transition-colors"
        >
          <HiOutlinePlus className="w-4 h-4" />
          Add Handover Note
        </button>
      </div>

      {/* Handover list */}
      {handoverLoading ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-12 text-center">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
          <p className="mt-2 text-sm text-slate-400">Loading handover notes...</p>
        </div>
      ) : handovers.length === 0 ? (
        <EmptyState
          icon={HiOutlineDocumentText}
          title="No handover notes"
          description={handoverDate ? `No notes found for ${formatDate(handoverDate)}` : 'No handover notes found'}
          action={
            <button
              onClick={onAddHandover}
              className="text-sm font-medium text-accent-500 hover:text-accent-600"
            >
              Create one now
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {handovers.map((note) => {
            const shiftCfg = getShiftTypeConfig(note.shift_type);
            return (
              <div
                key={note.id}
                className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-5"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <HiOutlineUser className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {note.staff ? `${note.staff.first_name} ${note.staff.last_name}` : getStaffName(note.staff_id)}
                    </span>
                  </div>
                  <Badge variant={shiftCfg.badge}>{shiftCfg.label}</Badge>
                  {note.shift_date && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <HiOutlineCalendarDays className="w-3.5 h-3.5" />
                      {formatDate(note.shift_date)}
                    </span>
                  )}
                  {note.property_id && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <HiOutlineBuildingOffice2 className="w-3.5 h-3.5" />
                      {note.property ? note.property.name : getPropertyName(note.property_id)}
                    </span>
                  )}
                </div>

                {/* Notes sections */}
                <div className="space-y-3">
                  {note.general_notes && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">General Notes</h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{note.general_notes}</p>
                    </div>
                  )}
                  {note.participant_notes && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Participant Notes</h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{note.participant_notes}</p>
                    </div>
                  )}
                  {note.maintenance_notes && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Maintenance Notes</h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{note.maintenance_notes}</p>
                    </div>
                  )}
                  {note.flagged_items && (
                    <div className="rounded-lg bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-800/50 p-3">
                      <h4 className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <HiOutlineExclamationTriangle className="w-3.5 h-3.5" />
                        Flagged Items
                      </h4>
                      <p className="text-sm text-red-700 dark:text-red-300 whitespace-pre-wrap">{note.flagged_items}</p>
                    </div>
                  )}
                </div>

                {/* Timestamp */}
                {note.created_at && (
                  <p className="mt-4 text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    <HiOutlineClock className="w-3 h-3" />
                    Created {new Date(note.created_at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Handover Modal ───────────────────────────────────────────────────────────

function HandoverModal({ staff, properties, onSave, onClose }) {
  const [form, setForm] = useState({
    staff_id: '',
    property_id: '',
    shift_date: toDateStr(new Date()),
    shift_type: 'morning',
    general_notes: '',
    participant_notes: '',
    maintenance_notes: '',
    flagged_items: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.staff_id) { setError('Staff member is required'); return; }
    if (!form.general_notes.trim()) { setError('General notes are required'); return; }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        property_id: form.property_id || null,
        participant_notes: form.participant_notes || null,
        maintenance_notes: form.maintenance_notes || null,
        flagged_items: form.flagged_items || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Add Handover Note"
      icon={HiOutlineDocumentText}
      size="lg"
    >
      <form onSubmit={handleSubmit}>
        <ModalBody>
          <div className="space-y-6">
            <ModalError message={error} />

            <FormRow>
              <FormSelect
                label="Staff Member"
                required
                value={form.staff_id}
                onChange={updateField('staff_id')}
              >
                <option value="">Select staff...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                ))}
              </FormSelect>
              <FormSelect
                label="Property"
                value={form.property_id}
                onChange={updateField('property_id')}
              >
                <option value="">No property</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </FormSelect>
            </FormRow>

            <FormRow>
              <FormInput
                label="Shift Date"
                type="date"
                value={form.shift_date}
                onChange={updateField('shift_date')}
              />
              <FormSelect
                label="Shift Type"
                value={form.shift_type}
                onChange={updateField('shift_type')}
              >
                {SHIFT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </FormSelect>
            </FormRow>

            <FormTextarea
              label="General Notes"
              required
              rows={4}
              value={form.general_notes}
              onChange={updateField('general_notes')}
              placeholder="Summary of the shift..."
            />

            <FormTextarea
              label="Participant Notes"
              rows={3}
              value={form.participant_notes}
              onChange={updateField('participant_notes')}
              placeholder="Any participant-specific observations..."
            />

            <FormTextarea
              label="Maintenance Notes"
              rows={3}
              value={form.maintenance_notes}
              onChange={updateField('maintenance_notes')}
              placeholder="Property maintenance issues..."
            />

            <div>
              <FormTextarea
                label="Flagged Items"
                rows={2}
                value={form.flagged_items}
                onChange={updateField('flagged_items')}
                placeholder="Urgent items requiring immediate attention..."
              />
              <p className="mt-1.5 text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
                <HiOutlineExclamationTriangle className="w-3 h-3" />
                Flagged items will be highlighted for management review
              </p>
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <ButtonSecondary onClick={onClose}>Cancel</ButtonSecondary>
          <ButtonPrimary type="submit" loading={saving}>
            Submit Handover
          </ButtonPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
}
