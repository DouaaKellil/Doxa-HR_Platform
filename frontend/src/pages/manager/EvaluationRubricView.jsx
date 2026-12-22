import { useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';

function EvaluationRubricView({ requests, rubrics, onSaveRubric }) {
  const [selectedRequestId, setSelectedRequestId] = useState(
    requests[0]?.id || ''
  );
  const [criteriaDraft, setCriteriaDraft] = useState({
    name: '',
    type: 'Essential',
    weight: 20,
    method: 'Panel interview',
    description: '',
  });
  const [formError, setFormError] = useState('');

  const activeCriteria = useMemo(
    () => rubrics[selectedRequestId] || [],
    [rubrics, selectedRequestId]
  );

  const totalWeight = useMemo(
    () =>
      activeCriteria.reduce(
        (sum, item) => sum + (Number(item.weight) || 0),
        0
      ),
    [activeCriteria]
  );

  const activeRequest = requests.find((r) => r.id === selectedRequestId);

  const handleAddCriterion = () => {
    if (!criteriaDraft.name.trim()) {
      setFormError('Criterion name is required.');
      return;
    }
    const weightNum = Number(criteriaDraft.weight);
    if (!weightNum || weightNum < 1 || weightNum > 100) {
      setFormError('Weight must be between 1% and 100%.');
      return;
    }

    const next = [
      ...activeCriteria,
      {
        id: `crit-${Date.now()}`,
        name: criteriaDraft.name.trim(),
        type: criteriaDraft.type,
        weight: weightNum,
        method: criteriaDraft.method,
        description: criteriaDraft.description.trim(),
      },
    ];
    onSaveRubric(selectedRequestId, next, false);
    setCriteriaDraft({
      name: '',
      type: 'Essential',
      weight: 20,
      method: 'Panel interview',
      description: '',
    });
    setFormError('');
  };

  const handleRemoveCriterion = (criterionId) => {
    const next = activeCriteria.filter((c) => c.id !== criterionId);
    onSaveRubric(selectedRequestId, next, false);
  };

  const handleWeightChange = (criterionId, value) => {
    const parsed = Math.max(0, Math.min(100, Number(value) || 0));
    const next = activeCriteria.map((c) =>
      c.id === criterionId ? { ...c, weight: parsed } : c
    );
    onSaveRubric(selectedRequestId, next, false);
  };

  const handleSaveAll = () => {
    if (totalWeight !== 100) {
      setFormError(
        `Total weight must equal 100% before finalizing (currently ${totalWeight}%).`
      );
      return;
    }
    setFormError('');
    onSaveRubric(selectedRequestId, activeCriteria, true);
  };

  return (
    <div>
      <header className="mgr-header">
        <div>
          <h1 className="mgr-title">Evaluation rubric</h1>
          <p className="mgr-subtitle">
            Define weighted criteria and assessment methods so evaluators score
            candidates consistently.
          </p>
        </div>
        <select
          className="mgr-select"
          value={selectedRequestId}
          onChange={(e) => {
            setSelectedRequestId(e.target.value);
            setFormError('');
          }}
          aria-label="Select hiring request"
        >
          {requests.map((req) => (
            <option key={req.id} value={req.id}>
              {req.title} ({req.id})
            </option>
          ))}
        </select>
      </header>

      <div className="mgr-dash-grid">
        <section className="mgr-card">
          <div className="mgr-table-head">
            <div>
              <h2 className="mgr-card-title" style={{ marginBottom: 2 }}>
                Criteria for {activeRequest?.title || 'request'}
              </h2>
              <p className="mgr-hint">
                Total weight:{' '}
                <strong
                  style={{
                    color:
                      totalWeight === 100
                        ? '#16794b'
                        : totalWeight > 100
                        ? '#b42318'
                        : 'var(--mgr-purple)',
                  }}
                >
                  {totalWeight}%
                </strong>{' '}
                / 100%
              </p>
            </div>
            <button
              type="button"
              className="mgr-btn mgr-btn-primary mgr-btn-sm"
              onClick={handleSaveAll}
            >
              <Save size={14} /> Save rubric
            </button>
          </div>

          {activeCriteria.length === 0 ? (
            <div className="mgr-empty">
              <div className="mgr-empty-title">No criteria yet</div>
              <p>Add evaluation criteria on the right to build this rubric.</p>
            </div>
          ) : (
            <div className="mgr-table-wrap">
              <table className="mgr-table">
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Type</th>
                    <th>Method</th>
                    <th>Weight (%)</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {activeCriteria.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="mgr-req-name">{item.name}</div>
                        {item.description && (
                          <div className="mgr-hint">{item.description}</div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`mgr-pill ${
                            item.type === 'Essential'
                              ? 'essential'
                              : 'acquirable'
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td>{item.method}</td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="mgr-input"
                          style={{ width: 74, padding: '6px 8px' }}
                          value={item.weight}
                          onChange={(e) =>
                            handleWeightChange(item.id, e.target.value)
                          }
                          aria-label={`Weight for ${item.name}`}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="mgr-chip-remove"
                          onClick={() => handleRemoveCriterion(item.id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mgr-card">
          <h2 className="mgr-card-title">Add criterion</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="mgr-field">
              <label className="mgr-label" htmlFor="crit-name">
                Criterion name <span className="mgr-req-star">*</span>
              </label>
              <input
                id="crit-name"
                className="mgr-input"
                placeholder="e.g. Technical problem solving"
                value={criteriaDraft.name}
                onChange={(e) =>
                  setCriteriaDraft((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
              />
            </div>

            <div className="mgr-form-grid">
              <div className="mgr-field">
                <label className="mgr-label" htmlFor="crit-type">
                  Skill type
                </label>
                <select
                  id="crit-type"
                  className="mgr-select"
                  value={criteriaDraft.type}
                  onChange={(e) =>
                    setCriteriaDraft((prev) => ({
                      ...prev,
                      type: e.target.value,
                    }))
                  }
                >
                  <option value="Essential">Essential</option>
                  <option value="Acquirable">Acquirable</option>
                </select>
              </div>
              <div className="mgr-field">
                <label className="mgr-label" htmlFor="crit-weight">
                  Weight (%)
                </label>
                <input
                  id="crit-weight"
                  type="number"
                  min="1"
                  max="100"
                  className="mgr-input"
                  value={criteriaDraft.weight}
                  onChange={(e) =>
                    setCriteriaDraft((prev) => ({
                      ...prev,
                      weight: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>

            <div className="mgr-field">
              <label className="mgr-label" htmlFor="crit-method">
                Assessment method
              </label>
              <select
                id="crit-method"
                className="mgr-select"
                value={criteriaDraft.method}
                onChange={(e) =>
                  setCriteriaDraft((prev) => ({
                    ...prev,
                    method: e.target.value,
                  }))
                }
              >
                <option value="Panel interview">Panel interview</option>
                <option value="Role-play exercise">Role-play exercise</option>
                <option value="Practical test">Practical test</option>
                <option value="Case interview">Case interview</option>
                <option value="Technical Q&A">Technical Q&amp;A</option>
              </select>
            </div>

            <div className="mgr-field">
              <label className="mgr-label" htmlFor="crit-desc">
                Guidance for evaluators
              </label>
              <textarea
                id="crit-desc"
                rows={3}
                className="mgr-textarea"
                placeholder="What does a strong answer or behavior look like?"
                value={criteriaDraft.description}
                onChange={(e) =>
                  setCriteriaDraft((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            {formError && <span className="mgr-error-text">{formError}</span>}

            <button
              type="button"
              className="mgr-btn mgr-btn-secondary"
              onClick={handleAddCriterion}
            >
              <Plus size={15} /> Add criterion
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default EvaluationRubricView;
