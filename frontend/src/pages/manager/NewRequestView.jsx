import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Plus, Send, Save, X } from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  location: '',
  positions: 1,
  reason: 'new_position',
  replacementFor: '',
  targetStartDate: '',
  budgetBracket: '',
  justification: '',
  responsibilities: [],
  essentialSkills: [],
  acquirableSkills: [],
};

function NewRequestView({ editingRequest, onSaveRequest, onCancel }) {
  const isClarification = editingRequest?.status === 'Info requested';
  const isDraftEdit = editingRequest?.status === 'Draft';

  const [form, setForm] = useState(EMPTY_FORM);
  const [responsibilityDraft, setResponsibilityDraft] = useState('');
  const [essentialDraft, setEssentialDraft] = useState('');
  const [acquirableDraft, setAcquirableDraft] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingRequest) {
      setForm({
        title: editingRequest.title || '',
        location: editingRequest.location || '',
        positions: editingRequest.positions || 1,
        reason: editingRequest.reason || 'new_position',
        replacementFor: editingRequest.replacementFor || '',
        targetStartDate: editingRequest.targetStartDate || '',
        budgetBracket: editingRequest.budgetBracket || '',
        justification: editingRequest.justification || '',
        responsibilities: editingRequest.responsibilities || [],
        essentialSkills: editingRequest.essentialSkills || [],
        acquirableSkills: editingRequest.acquirableSkills || [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [editingRequest]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const addListItem = (field, value, resetFn) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    setForm((prev) => {
      if (prev[field].includes(cleaned)) return prev;
      return { ...prev, [field]: [...prev[field], cleaned] };
    });
    resetFn('');
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const removeListItem = (field, index) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const validate = (isSubmitting) => {
    const nextErrors = {};

    if (!form.title.trim()) {
      nextErrors.title = 'Job title is required.';
    }
    if (!form.location.trim()) {
      nextErrors.location = 'Location is required.';
    }
    if (!form.positions || Number(form.positions) < 1) {
      nextErrors.positions = 'Enter at least 1 position.';
    }

    if (isSubmitting) {
      if (form.reason === 'departure' && !form.replacementFor.trim()) {
        nextErrors.replacementFor =
          'Specify the departing employee or role being backfilled.';
      }
      if (!form.targetStartDate) {
        nextErrors.targetStartDate = 'Target start date is required.';
      }
      if (!form.budgetBracket.trim()) {
        nextErrors.budgetBracket = 'Approved budget bracket is required.';
      }
      if (!form.justification.trim()) {
        nextErrors.justification = 'Provide business context for HR review.';
      }
      if (form.responsibilities.length === 0) {
        nextErrors.responsibilities =
          'Add at least one clear job responsibility.';
      }
      if (form.essentialSkills.length === 0) {
        nextErrors.essentialSkills =
          'Define at least one essential (must-have) skill.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAction = (mode) => {
    const isSubmitting = mode === 'submit';
    if (!validate(isSubmitting)) return;
    onSaveRequest(form, mode, editingRequest?.id || null);
  };

  const missingSet = new Set(editingRequest?.missingFields || []);

  return (
    <div>
      <header className="mgr-header">
        <div>
          <h1 className="mgr-title">
            {isClarification
              ? `Complete "${editingRequest.title}"`
              : isDraftEdit
              ? `Edit draft: ${editingRequest.title}`
              : 'New hiring request'}
          </h1>
          <p className="mgr-subtitle">
            Step 1 · Identification of the need — clarify responsibilities and
            separate essential skills from trainable ones.
          </p>
        </div>
        <button
          type="button"
          className="mgr-btn mgr-btn-secondary"
          onClick={onCancel}
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </button>
      </header>

      {isClarification && (
        <div className="mgr-callout" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>
              HR requested clarification ({editingRequest.hrAuthor} ·{' '}
              {editingRequest.hrDate}):
            </strong>{' '}
            {editingRequest.hrNote}
          </div>
        </div>
      )}

      <div className="mgr-card">
        <div className="mgr-form-grid">
          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-title">
              Job title <span className="mgr-req-star">*</span>
            </label>
            <input
              id="req-title"
              className={`mgr-input ${errors.title ? 'has-error' : ''}`}
              placeholder="e.g. Account manager"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
            {errors.title && (
              <span className="mgr-error-text">{errors.title}</span>
            )}
          </div>

          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-location">
              Location <span className="mgr-req-star">*</span>
            </label>
            <input
              id="req-location"
              className={`mgr-input ${errors.location ? 'has-error' : ''}`}
              placeholder="e.g. Algiers or Oran"
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
            />
            {errors.location && (
              <span className="mgr-error-text">{errors.location}</span>
            )}
          </div>

          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-reason">
              Reason for staffing need <span className="mgr-req-star">*</span>
            </label>
            <select
              id="req-reason"
              className="mgr-select"
              value={form.reason}
              onChange={(e) => updateField('reason', e.target.value)}
            >
              <option value="new_position">Creation of a new position</option>
              <option value="departure">Replacement following departure</option>
              <option value="increase">Increase in business activity</option>
            </select>
          </div>

          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-positions">
              Number of positions <span className="mgr-req-star">*</span>
            </label>
            <input
              id="req-positions"
              type="number"
              min="1"
              max="50"
              className={`mgr-input ${errors.positions ? 'has-error' : ''}`}
              value={form.positions}
              onChange={(e) => updateField('positions', Number(e.target.value))}
            />
            {errors.positions && (
              <span className="mgr-error-text">{errors.positions}</span>
            )}
          </div>

          {form.reason === 'departure' && (
            <div className="mgr-field is-full">
              <label className="mgr-label" htmlFor="req-replacement">
                Departing employee / role being replaced{' '}
                <span className="mgr-req-star">*</span>
              </label>
              <input
                id="req-replacement"
                className={`mgr-input ${
                  errors.replacementFor ? 'has-error' : ''
                }`}
                placeholder="e.g. Karim Mansouri (transferred to Algiers HQ)"
                value={form.replacementFor}
                onChange={(e) => updateField('replacementFor', e.target.value)}
              />
              {errors.replacementFor && (
                <span className="mgr-error-text">{errors.replacementFor}</span>
              )}
            </div>
          )}

          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-start-date">
              Target start date <span className="mgr-req-star">*</span>
              {missingSet.has('targetStartDate') && (
                <span
                  className="mgr-pill info"
                  style={{ marginLeft: 8, padding: '2px 8px' }}
                >
                  Requested by HR
                </span>
              )}
            </label>
            <input
              id="req-start-date"
              type="date"
              className={`mgr-input ${
                errors.targetStartDate ? 'has-error' : ''
              }`}
              value={form.targetStartDate}
              onChange={(e) => updateField('targetStartDate', e.target.value)}
            />
            {errors.targetStartDate && (
              <span className="mgr-error-text">{errors.targetStartDate}</span>
            )}
          </div>

          <div className="mgr-field">
            <label className="mgr-label" htmlFor="req-budget">
              Budget / salary bracket <span className="mgr-req-star">*</span>
              {missingSet.has('budgetBracket') && (
                <span
                  className="mgr-pill info"
                  style={{ marginLeft: 8, padding: '2px 8px' }}
                >
                  Requested by HR
                </span>
              )}
            </label>
            <input
              id="req-budget"
              className={`mgr-input ${errors.budgetBracket ? 'has-error' : ''}`}
              placeholder="e.g. 140k – 170k DZD / month"
              value={form.budgetBracket}
              onChange={(e) => updateField('budgetBracket', e.target.value)}
            />
            {errors.budgetBracket && (
              <span className="mgr-error-text">{errors.budgetBracket}</span>
            )}
          </div>

          <div className="mgr-field is-full">
            <label className="mgr-label" htmlFor="req-justification">
              Business justification <span className="mgr-req-star">*</span>
            </label>
            <textarea
              id="req-justification"
              rows={3}
              className={`mgr-textarea ${
                errors.justification ? 'has-error' : ''
              }`}
              placeholder="Explain why this role is needed and the impact on team objectives."
              value={form.justification}
              onChange={(e) => updateField('justification', e.target.value)}
            />
            {errors.justification && (
              <span className="mgr-error-text">{errors.justification}</span>
            )}
          </div>

          <div className="mgr-field is-full">
            <label className="mgr-label" htmlFor="resp-input">
              Key job responsibilities <span className="mgr-req-star">*</span>
            </label>
            <div className="mgr-skill-input-row">
              <input
                id="resp-input"
                className="mgr-input"
                placeholder="Add a concrete responsibility and press Add"
                value={responsibilityDraft}
                onChange={(e) => setResponsibilityDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addListItem(
                      'responsibilities',
                      responsibilityDraft,
                      setResponsibilityDraft
                    );
                  }
                }}
              />
              <button
                type="button"
                className="mgr-btn mgr-btn-secondary"
                onClick={() =>
                  addListItem(
                    'responsibilities',
                    responsibilityDraft,
                    setResponsibilityDraft
                  )
                }
              >
                <Plus size={15} /> Add
              </button>
            </div>
            {errors.responsibilities && (
              <span className="mgr-error-text">{errors.responsibilities}</span>
            )}
            {form.responsibilities.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  marginTop: 8,
                }}
              >
                {form.responsibilities.map((item, idx) => (
                  <div key={`${item}-${idx}`} className="mgr-list-row">
                    <span>{item}</span>
                    <button
                      type="button"
                      className="mgr-chip-remove"
                      onClick={() => removeListItem('responsibilities', idx)}
                      aria-label="Remove responsibility"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mgr-field is-full">
            <div className="mgr-skill-columns">
              <div className="mgr-skill-box">
                <div className="mgr-label">
                  Essential skills (must-have){' '}
                  <span className="mgr-req-star">*</span>
                </div>
                <p className="mgr-hint">
                  Required from day one to perform the core role.
                </p>
                <div className="mgr-skill-input-row">
                  <input
                    className="mgr-input"
                    placeholder="e.g. SQL & data modeling"
                    value={essentialDraft}
                    onChange={(e) => setEssentialDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListItem(
                          'essentialSkills',
                          essentialDraft,
                          setEssentialDraft
                        );
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                    onClick={() =>
                      addListItem(
                        'essentialSkills',
                        essentialDraft,
                        setEssentialDraft
                      )
                    }
                  >
                    Add
                  </button>
                </div>
                {errors.essentialSkills && (
                  <span className="mgr-error-text">
                    {errors.essentialSkills}
                  </span>
                )}
                <div className="mgr-chip-list">
                  {form.essentialSkills.map((skill, idx) => (
                    <span key={skill} className="mgr-chip is-essential">
                      {skill}
                      <button
                        type="button"
                        className="mgr-chip-remove"
                        onClick={() => removeListItem('essentialSkills', idx)}
                        aria-label={`Remove ${skill}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="mgr-skill-box">
                <div className="mgr-label">
                  Acquirable after hiring (trainable)
                </div>
                <p className="mgr-hint">
                  Helpful skills that can be learned during onboarding.
                </p>
                <div className="mgr-skill-input-row">
                  <input
                    className="mgr-input"
                    placeholder="e.g. Internal ERP workflow"
                    value={acquirableDraft}
                    onChange={(e) => setAcquirableDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListItem(
                          'acquirableSkills',
                          acquirableDraft,
                          setAcquirableDraft
                        );
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                    onClick={() =>
                      addListItem(
                        'acquirableSkills',
                        acquirableDraft,
                        setAcquirableDraft
                      )
                    }
                  >
                    Add
                  </button>
                </div>
                <div className="mgr-chip-list">
                  {form.acquirableSkills.map((skill, idx) => (
                    <span key={skill} className="mgr-chip is-acquirable">
                      {skill}
                      <button
                        type="button"
                        className="mgr-chip-remove"
                        onClick={() => removeListItem('acquirableSkills', idx)}
                        aria-label={`Remove ${skill}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mgr-form-actions">
          <button
            type="button"
            className="mgr-btn mgr-btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          {!isClarification && (
            <button
              type="button"
              className="mgr-btn mgr-btn-secondary"
              onClick={() => handleAction('draft')}
            >
              <Save size={15} />
              Save draft
            </button>
          )}
          <button
            type="button"
            className="mgr-btn mgr-btn-primary"
            onClick={() => handleAction('submit')}
          >
            <Send size={15} />
            {isClarification ? 'Resubmit to HR' : 'Submit to HR'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default NewRequestView;
